using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Nexus.Application;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;
using Nexus.Domain.Entities;
using Nexus.Domain.Logic;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

public sealed class CustomerService : ICustomerService
{
    private static readonly string[] SegmentList = { Segments.Residential, Segments.Sme, Segments.Corporate };
    private static readonly Regex PhonePattern = new(@"^\+?[0-9]{7,15}$", RegexOptions.Compiled);

    private readonly NexusDbContext _db;
    private readonly ICurrentUser _user;

    public CustomerService(NexusDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<PagedResult<CustomerListItem>> ListAsync(CustomerQuery q, CancellationToken ct)
    {
        var page = PagedResult<CustomerListItem>.NormalizePage(q.Page);
        var size = PagedResult<CustomerListItem>.NormalizeSize(q.PageSize);

        IQueryable<Customer> query = _db.Customers.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            // "starts with" keeps the query index-friendly on 250k+ rows.
            var s = q.Search.Trim();
            query = query.Where(c => c.FullName.StartsWith(s) || c.CustomerNo.StartsWith(s) || (c.Phone != null && c.Phone.StartsWith(s)));
        }
        if (!string.IsNullOrWhiteSpace(q.Segment))
        {
            var segment = q.Segment;
            query = query.Where(c => c.Segment == segment);
        }
        if (!string.IsNullOrWhiteSpace(q.Status))
        {
            var status = q.Status;
            query = query.Where(c => c.Status == status);
        }
        if (q.GovernorateId.HasValue)
        {
            var gov = q.GovernorateId.Value;
            query = query.Where(c => c.GovernorateId == gov);
        }

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderBy(c => c.CustomerId)
            .Skip((page - 1) * size).Take(size)
            .Select(c => new CustomerListItem(c.CustomerId, c.CustomerNo, c.FullName, c.Segment, c.Phone,
                c.GovernorateId, c.Status, c.Subscriptions.Count))
            .ToListAsync(ct);

        return new PagedResult<CustomerListItem>(items, total, page, size);
    }

    public async Task<Result<CustomerDetail>> GetAsync(int customerId, CancellationToken ct)
    {
        var c = await _db.Customers.AsNoTracking().FirstOrDefaultAsync(x => x.CustomerId == customerId, ct);
        if (c is null) return Result<CustomerDetail>.NotFound("Customer not found.");

        var subs = await _db.Subscriptions.AsNoTracking()
            .Where(s => s.CustomerId == customerId)
            .Include(s => s.Plan)
            .OrderBy(s => s.SubscriptionId)
            .ToListAsync(ct);

        var invoices = await _db.Invoices.AsNoTracking()
            .Where(i => i.CustomerId == customerId)
            .OrderByDescending(i => i.PeriodStart)
            .Take(6)
            .ToListAsync(ct);

        var outstanding = await _db.Invoices
            .Where(i => i.CustomerId == customerId && i.Status == InvoiceStatus.Issued)
            .SumAsync(i => i.Total - i.PaidAmount, ct);

        var openTickets = await _db.SupportTickets
            .CountAsync(t => t.CustomerId == customerId && (t.Status == TicketStatus.Open || t.Status == TicketStatus.InProgress), ct);

        var today = DateTime.UtcNow.Date;
        var detail = new CustomerDetail(
            c.CustomerId, c.CustomerNo, c.FullName, c.Segment, c.Email, c.Phone, c.GovernorateId, c.Status, c.CreatedAt,
            subs.Select(s => Support.ToDto(s, s.Plan!)).ToList(),
            invoices.Select(i => Support.ToListItem(i, c.FullName, today)).ToList(),
            openTickets, outstanding);

        return Result<CustomerDetail>.Ok(detail);
    }

    public async Task<Result<CustomerDetail>> CreateAsync(CreateCustomerRequest r, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(r.FullName) || r.FullName.Trim().Length > 200)
            return Result<CustomerDetail>.BadRequest("Customer name is required (200 characters at most).");
        if (!SegmentList.Contains(r.Segment))
            return Result<CustomerDetail>.BadRequest("Segment must be Residential, SME or Corporate.");
        if (!string.IsNullOrWhiteSpace(r.Phone) && !PhonePattern.IsMatch(r.Phone.Trim()))
            return Result<CustomerDetail>.BadRequest("Phone number must contain 7 to 15 digits.");
        if (!await _db.Governorates.AnyAsync(g => g.GovernorateId == r.GovernorateId, ct))
            return Result<CustomerDetail>.BadRequest("Unknown governorate.");

        var customer = new Customer
        {
            CustomerNo = Support.NewCode("CN"),
            FullName = r.FullName.Trim(),
            Segment = r.Segment,
            Email = string.IsNullOrWhiteSpace(r.Email) ? null : r.Email.Trim(),
            Phone = string.IsNullOrWhiteSpace(r.Phone) ? null : r.Phone.Trim(),
            GovernorateId = r.GovernorateId,
            Status = "Active",
            CreatedAt = DateTime.UtcNow
        };
        _db.Customers.Add(customer);
        _db.Audit(_user, "CustomerCreated", "Customer", customer.CustomerNo, customer.FullName);
        await _db.SaveChangesAsync(ct);

        var created = await GetAsync(customer.CustomerId, ct);
        return Result<CustomerDetail>.Created(created.Value!);
    }

    public async Task<Result<SubscriptionDto>> CreateSubscriptionAsync(CreateSubscriptionRequest r, CancellationToken ct)
    {
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.CustomerId == r.CustomerId, ct);
        if (customer is null) return Result<SubscriptionDto>.NotFound("Customer not found.");
        if (customer.Status == "Closed") return Result<SubscriptionDto>.Conflict("Closed customers cannot get new subscriptions.");

        var plan = await _db.Plans.AsNoTracking().FirstOrDefaultAsync(p => p.PlanId == r.PlanId && p.IsActive, ct);
        if (plan is null) return Result<SubscriptionDto>.BadRequest("Unknown or inactive plan.");

        var prefix = plan.ServiceType switch
        {
            ServiceTypes.Fiber => "FTTH",
            ServiceTypes.Dsl => "DSL",
            ServiceTypes.Voice => "LL",
            _ => "MOB"
        };

        var sub = new Subscription
        {
            CustomerId = customer.CustomerId,
            PlanId = plan.PlanId,
            ServiceNumber = Support.NewCode(prefix, 12),
            ServiceType = plan.ServiceType,
            Status = SubscriptionStatus.Active,
            ActivatedAt = DateTime.UtcNow.Date,
            GovernorateId = customer.GovernorateId,
            WalletBalance = 0
        };
        _db.Subscriptions.Add(sub);

        if (customer.Status != "Active") customer.Status = "Active";

        _db.Audit(_user, "SubscriptionCreated", "Subscription", sub.ServiceNumber, $"Customer {customer.CustomerNo}, plan {plan.Code}");
        await _db.SaveChangesAsync(ct);

        return Result<SubscriptionDto>.Created(Support.ToDto(sub, plan));
    }

    public async Task<Result<SubscriptionDto>> ChangePlanAsync(int subscriptionId, ChangePlanRequest r, CancellationToken ct)
    {
        var sub = await _db.Subscriptions.Include(s => s.Plan).FirstOrDefaultAsync(s => s.SubscriptionId == subscriptionId, ct);
        if (sub is null) return Result<SubscriptionDto>.NotFound("Subscription not found.");

        var plan = await _db.Plans.AsNoTracking().FirstOrDefaultAsync(p => p.PlanId == r.PlanId && p.IsActive, ct);
        if (plan is null) return Result<SubscriptionDto>.BadRequest("Unknown or inactive plan.");

        if (!SubscriptionRules.CanChangePlan(sub.Status, sub.ServiceType, plan.ServiceType))
            return Result<SubscriptionDto>.Conflict("A plan can only be changed on a live subscription and within the same service type.");

        var oldCode = sub.Plan?.Code;
        sub.PlanId = plan.PlanId;
        _db.Audit(_user, "PlanChanged", "Subscription", sub.ServiceNumber, $"{oldCode} to {plan.Code}");
        await _db.SaveChangesAsync(ct);

        return Result<SubscriptionDto>.Ok(Support.ToDto(sub, plan));
    }

    public async Task<Result<SubscriptionDto>> ChangeStatusAsync(int subscriptionId, ChangeSubscriptionStatusRequest r, CancellationToken ct)
    {
        var sub = await _db.Subscriptions.Include(s => s.Plan).FirstOrDefaultAsync(s => s.SubscriptionId == subscriptionId, ct);
        if (sub is null) return Result<SubscriptionDto>.NotFound("Subscription not found.");

        if (!SubscriptionRules.CanTransition(sub.Status, r.Status))
            return Result<SubscriptionDto>.Conflict($"A {sub.Status} subscription cannot become {r.Status}.");

        var previous = sub.Status;
        sub.Status = r.Status;
        sub.TerminatedAt = r.Status == SubscriptionStatus.Terminated ? DateTime.UtcNow.Date : null;
        _db.Audit(_user, "SubscriptionStatusChanged", "Subscription", sub.ServiceNumber, $"{previous} to {r.Status}");
        await _db.SaveChangesAsync(ct);

        await RefreshCustomerStatusAsync(sub.CustomerId, ct);

        return Result<SubscriptionDto>.Ok(Support.ToDto(sub, sub.Plan!));
    }

    /// <summary>A customer follows the state of its subscriptions: active, suspended or closed.</summary>
    private async Task RefreshCustomerStatusAsync(int customerId, CancellationToken ct)
    {
        var statuses = await _db.Subscriptions.Where(s => s.CustomerId == customerId).Select(s => s.Status).ToListAsync(ct);
        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.CustomerId == customerId, ct);
        if (customer is null) return;

        customer.Status =
            statuses.Contains(SubscriptionStatus.Active) ? "Active" :
            statuses.Contains(SubscriptionStatus.Suspended) ? "Suspended" : "Closed";

        await _db.SaveChangesAsync(ct);
    }
}
