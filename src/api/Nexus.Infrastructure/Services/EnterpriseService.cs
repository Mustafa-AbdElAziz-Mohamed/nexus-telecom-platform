using Microsoft.EntityFrameworkCore;
using Nexus.Application;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;
using Nexus.Domain.Entities;
using Nexus.Domain.Logic;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

public sealed class EnterpriseService : IEnterpriseService
{
    private readonly NexusDbContext _db;
    private readonly ICurrentUser _user;

    public EnterpriseService(NexusDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<EnterpriseDashboardDto> GetDashboardAsync(CancellationToken ct)
    {
        var today = DateTime.UtcNow.Date;
        var horizon = today.AddDays(90);

        var accounts = await _db.EnterpriseAccounts.CountAsync(ct);
        var mrr = await _db.ServiceOrders.Where(o => o.Status == OrderStatus.Provisioned).SumAsync(o => o.MonthlyCharge, ct);
        var pending = await _db.ServiceOrders.CountAsync(o => o.Status == OrderStatus.Requested, ct);
        var expiring = await _db.EnterpriseAccounts.CountAsync(a => a.ContractEnd >= today && a.ContractEnd <= horizon, ct);

        var byCategory = await (from o in _db.ServiceOrders.AsNoTracking()
                                join s in _db.ServiceCatalog.AsNoTracking() on o.ServiceId equals s.ServiceId
                                where o.Status == OrderStatus.Provisioned
                                group o.MonthlyCharge by s.Category into g
                                select new CategoryRevenue(g.Key, g.Sum()))
            .ToListAsync(ct);

        return new EnterpriseDashboardDto(accounts, mrr, pending, expiring,
            await GetFacilitiesAsync(ct), byCategory.OrderByDescending(c => c.Amount).ToList());
    }

    public async Task<IReadOnlyList<FacilityDto>> GetFacilitiesAsync(CancellationToken ct)
    {
        var facilities = await _db.Facilities.AsNoTracking().OrderBy(f => f.FacilityId).ToListAsync(ct);
        var used = await UsedCapacityAsync(ct);

        return facilities.Select(f =>
        {
            var (racks, kw) = used.GetValueOrDefault(f.FacilityId, (0m, 0m));
            var rackUtil = CapacityPlanner.Utilization(racks, f.TotalRacks);
            var powerUtil = CapacityPlanner.Utilization(kw, f.TotalPowerKw);
            return new FacilityDto(f.FacilityId, f.Code, f.Name, f.GovernorateId, f.Tier, f.TotalRacks, f.TotalPowerKw,
                Math.Round(racks, 2), Math.Round(kw, 2), Math.Round(rackUtil, 4), Math.Round(powerUtil, 4),
                CapacityPlanner.Health(Math.Max(rackUtil, powerUtil)));
        }).ToList();
    }

    public async Task<IReadOnlyList<ServiceCatalogDto>> GetCatalogAsync(CancellationToken ct)
        => await _db.ServiceCatalog.AsNoTracking().Where(s => s.IsActive).OrderBy(s => s.ServiceId)
            .Select(s => new ServiceCatalogDto(s.ServiceId, s.Code, s.NameEn, s.NameAr, s.Category, s.Unit,
                s.MonthlyUnitPrice, s.RacksPerUnit, s.PowerKwPerUnit))
            .ToListAsync(ct);

    public async Task<PagedResult<AccountListItem>> ListAccountsAsync(string? search, int page, int pageSize, CancellationToken ct)
    {
        page = PagedResult<AccountListItem>.NormalizePage(page);
        pageSize = PagedResult<AccountListItem>.NormalizeSize(pageSize);

        IQueryable<EnterpriseAccount> query = _db.EnterpriseAccounts.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            query = query.Where(a => a.CompanyName.StartsWith(s) || a.Industry.StartsWith(s));
        }

        var total = await query.CountAsync(ct);
        var accounts = await query.OrderBy(a => a.CompanyName).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        var ids = accounts.Select(a => a.AccountId).ToList();
        var stats = await _db.ServiceOrders.AsNoTracking()
            .Where(o => ids.Contains(o.AccountId) && o.Status == OrderStatus.Provisioned)
            .GroupBy(o => o.AccountId)
            .Select(g => new { AccountId = g.Key, Orders = g.Count(), Mrr = g.Sum(x => x.MonthlyCharge) })
            .ToListAsync(ct);

        var items = accounts.Select(a =>
        {
            var st = stats.FirstOrDefault(x => x.AccountId == a.AccountId);
            return new AccountListItem(a.AccountId, a.CustomerId, a.CompanyName, a.Industry, a.AccountManager,
                a.ContractEnd, st?.Orders ?? 0, st?.Mrr ?? 0m);
        }).ToList();

        return new PagedResult<AccountListItem>(items, total, page, pageSize);
    }

    public async Task<Result<AccountDetail>> GetAccountAsync(int accountId, CancellationToken ct)
    {
        var a = await _db.EnterpriseAccounts.AsNoTracking().FirstOrDefaultAsync(x => x.AccountId == accountId, ct);
        if (a is null) return Result<AccountDetail>.NotFound("Account not found.");

        var orders = await _db.ServiceOrders.AsNoTracking()
            .Where(o => o.AccountId == accountId)
            .Include(o => o.Account).Include(o => o.Service).Include(o => o.Facility)
            .OrderByDescending(o => o.OrderId)
            .ToListAsync(ct);

        var mrr = orders.Where(o => o.Status == OrderStatus.Provisioned).Sum(o => o.MonthlyCharge);
        return Result<AccountDetail>.Ok(new AccountDetail(a.AccountId, a.CustomerId, a.CompanyName, a.Industry,
            a.AccountManager, a.ContractStart, a.ContractEnd, mrr, orders.Select(ToDto).ToList()));
    }

    public async Task<PagedResult<OrderDto>> ListOrdersAsync(OrderQuery q, CancellationToken ct)
    {
        var page = PagedResult<OrderDto>.NormalizePage(q.Page);
        var size = PagedResult<OrderDto>.NormalizeSize(q.PageSize);

        IQueryable<ServiceOrder> query = _db.ServiceOrders.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(q.Status))
        {
            var status = q.Status;
            query = query.Where(o => o.Status == status);
        }
        if (q.FacilityId.HasValue)
        {
            var f = q.FacilityId.Value;
            query = query.Where(o => o.FacilityId == f);
        }
        if (q.AccountId.HasValue)
        {
            var a = q.AccountId.Value;
            query = query.Where(o => o.AccountId == a);
        }

        var total = await query.CountAsync(ct);
        var rows = await query.OrderByDescending(o => o.OrderId)
            .Skip((page - 1) * size).Take(size)
            .Include(o => o.Account).Include(o => o.Service).Include(o => o.Facility)
            .ToListAsync(ct);

        return new PagedResult<OrderDto>(rows.Select(ToDto).ToList(), total, page, size);
    }

    public async Task<Result<CapacityCheckDto>> CheckCapacityAsync(int facilityId, int serviceId, int quantity, CancellationToken ct)
    {
        if (quantity < 1) return Result<CapacityCheckDto>.BadRequest("Quantity must be at least 1.");

        var facility = await _db.Facilities.AsNoTracking().FirstOrDefaultAsync(f => f.FacilityId == facilityId, ct);
        var service = await _db.ServiceCatalog.AsNoTracking().FirstOrDefaultAsync(s => s.ServiceId == serviceId, ct);
        if (facility is null || service is null) return Result<CapacityCheckDto>.NotFound("Facility or service not found.");

        return Result<CapacityCheckDto>.Ok(await CheckAsync(facility, service, quantity, ct));
    }

    public async Task<Result<OrderDto>> CreateOrderAsync(CreateOrderRequest r, CancellationToken ct)
    {
        if (r.Quantity < 1 || r.Quantity > 1000)
            return Result<OrderDto>.BadRequest("Quantity must be between 1 and 1,000.");

        var account = await _db.EnterpriseAccounts.AsNoTracking().FirstOrDefaultAsync(a => a.AccountId == r.AccountId, ct);
        if (account is null) return Result<OrderDto>.BadRequest("Unknown account.");
        var service = await _db.ServiceCatalog.AsNoTracking().FirstOrDefaultAsync(s => s.ServiceId == r.ServiceId && s.IsActive, ct);
        if (service is null) return Result<OrderDto>.BadRequest("Unknown or inactive service.");
        if (!await _db.Facilities.AnyAsync(f => f.FacilityId == r.FacilityId, ct))
            return Result<OrderDto>.BadRequest("Unknown facility.");

        var order = new ServiceOrder
        {
            AccountId = account.AccountId,
            ServiceId = service.ServiceId,
            FacilityId = r.FacilityId,
            Quantity = r.Quantity,
            Status = OrderStatus.Requested,
            RequestedAt = DateTime.UtcNow,
            MonthlyCharge = r.Quantity * service.MonthlyUnitPrice,
            Notes = string.IsNullOrWhiteSpace(r.Notes) ? null : r.Notes.Trim()
        };
        _db.ServiceOrders.Add(order);
        _db.Audit(_user, "OrderRequested", "ServiceOrder", account.CompanyName, $"{r.Quantity} x {service.Code}");
        await _db.SaveChangesAsync(ct);

        return Result<OrderDto>.Created(await LoadOrderAsync(order.OrderId, ct));
    }

    public async Task<Result<OrderDto>> ProvisionOrderAsync(int orderId, CancellationToken ct)
    {
        var order = await _db.ServiceOrders.Include(o => o.Service).Include(o => o.Facility)
            .FirstOrDefaultAsync(o => o.OrderId == orderId, ct);
        if (order is null) return Result<OrderDto>.NotFound("Order not found.");
        if (order.Status != OrderStatus.Requested)
            return Result<OrderDto>.Conflict("Only requested orders can be provisioned.");

        var check = await CheckAsync(order.Facility!, order.Service!, order.Quantity, ct);
        if (!check.Allowed)
            return Result<OrderDto>.Conflict(check.Reason ?? "Not enough capacity.");

        order.Status = OrderStatus.Provisioned;
        order.ProvisionedAt = DateTime.UtcNow;
        _db.Audit(_user, "OrderProvisioned", "ServiceOrder", order.OrderId.ToString(), $"{order.Quantity} x {order.Service!.Code} at {order.Facility!.Code}");
        await _db.SaveChangesAsync(ct);

        return Result<OrderDto>.Ok(await LoadOrderAsync(orderId, ct));
    }

    public async Task<Result<OrderDto>> CancelOrderAsync(int orderId, CancellationToken ct)
    {
        var order = await _db.ServiceOrders.FirstOrDefaultAsync(o => o.OrderId == orderId, ct);
        if (order is null) return Result<OrderDto>.NotFound("Order not found.");
        if (order.Status == OrderStatus.Cancelled)
            return Result<OrderDto>.Conflict("This order is already cancelled.");

        order.Status = OrderStatus.Cancelled;
        _db.Audit(_user, "OrderCancelled", "ServiceOrder", order.OrderId.ToString(), null);
        await _db.SaveChangesAsync(ct);

        return Result<OrderDto>.Ok(await LoadOrderAsync(orderId, ct));
    }

    private async Task<CapacityCheckDto> CheckAsync(Facility facility, ServiceCatalogItem service, int quantity, CancellationToken ct)
    {
        var used = await UsedCapacityAsync(ct);
        var (racks, kw) = used.GetValueOrDefault(facility.FacilityId, (0m, 0m));

        var capacity = new FacilityCapacity(facility.TotalRacks, facility.TotalPowerKw, racks, kw);
        var check = CapacityPlanner.Check(capacity, quantity * service.RacksPerUnit, quantity * service.PowerKwPerUnit);

        return new CapacityCheckDto(check.Allowed, check.Reason, Math.Round(check.RacksAfter, 2), Math.Round(check.PowerAfterKw, 2),
            Math.Round(CapacityPlanner.Utilization(check.RacksAfter, facility.TotalRacks), 4),
            Math.Round(CapacityPlanner.Utilization(check.PowerAfterKw, facility.TotalPowerKw), 4));
    }

    private async Task<Dictionary<int, (decimal Racks, decimal Kw)>> UsedCapacityAsync(CancellationToken ct)
    {
        var rows = await (from o in _db.ServiceOrders.AsNoTracking()
                          join s in _db.ServiceCatalog.AsNoTracking() on o.ServiceId equals s.ServiceId
                          where o.Status == OrderStatus.Provisioned
                          group new { o.Quantity, s.RacksPerUnit, s.PowerKwPerUnit } by o.FacilityId into g
                          select new
                          {
                              FacilityId = g.Key,
                              Racks = g.Sum(x => x.Quantity * x.RacksPerUnit),
                              Kw = g.Sum(x => x.Quantity * x.PowerKwPerUnit)
                          }).ToListAsync(ct);

        return rows.ToDictionary(r => r.FacilityId, r => (r.Racks, r.Kw));
    }

    private async Task<OrderDto> LoadOrderAsync(int orderId, CancellationToken ct)
    {
        var order = await _db.ServiceOrders.AsNoTracking()
            .Include(o => o.Account).Include(o => o.Service).Include(o => o.Facility)
            .FirstAsync(o => o.OrderId == orderId, ct);
        return ToDto(order);
    }

    private static OrderDto ToDto(ServiceOrder o) => new(
        o.OrderId, o.AccountId, o.Account?.CompanyName ?? "", o.ServiceId, o.Service?.Code ?? "",
        o.Service?.NameEn ?? "", o.Service?.NameAr ?? "", o.Service?.Category ?? "", o.Service?.Unit ?? "",
        o.FacilityId, o.Facility?.Name ?? "", o.Quantity, o.Status, o.RequestedAt, o.ProvisionedAt, o.MonthlyCharge,
        o.Quantity * (o.Service?.RacksPerUnit ?? 0m), o.Quantity * (o.Service?.PowerKwPerUnit ?? 0m), o.Notes);
}
