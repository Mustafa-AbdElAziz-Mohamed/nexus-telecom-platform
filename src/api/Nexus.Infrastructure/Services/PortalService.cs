using Microsoft.EntityFrameworkCore;
using Nexus.Application;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;
using Nexus.Domain.Entities;
using Nexus.Domain.Logic;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

/// <summary>Self-service portal. Every method takes the customer id from the signed-in user, never from the request.</summary>
public sealed class PortalService : IPortalService
{
    private static readonly string[] TicketCategories = { "Billing", "Connectivity", "Speed", "Service", "Other" };

    private readonly NexusDbContext _db;
    private readonly ICurrentUser _user;

    public PortalService(NexusDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<Result<PortalOverviewDto>> GetOverviewAsync(int customerId, CancellationToken ct)
    {
        var customer = await _db.Customers.AsNoTracking().FirstOrDefaultAsync(c => c.CustomerId == customerId, ct);
        if (customer is null) return Result<PortalOverviewDto>.NotFound("Customer not found.");

        var now = DateTime.UtcNow;
        var today = now.Date;
        var monthStart = new DateTime(now.Year, now.Month, 1);

        var subs = await _db.Subscriptions.AsNoTracking()
            .Where(s => s.CustomerId == customerId)
            .Include(s => s.Plan)
            .OrderBy(s => s.SubscriptionId)
            .ToListAsync(ct);

        var subIds = subs.Select(s => s.SubscriptionId).ToList();
        var usage = await _db.UsageRecords.AsNoTracking()
            .Where(u => subIds.Contains(u.SubscriptionId) && u.UsageDate >= monthStart)
            .GroupBy(u => new { u.SubscriptionId, u.UsageType })
            .Select(g => new { g.Key.SubscriptionId, g.Key.UsageType, Qty = g.Sum(x => x.Quantity) })
            .ToListAsync(ct);

        var portalSubs = subs.Select(s =>
        {
            var plan = s.Plan!;
            var data = usage.Where(u => u.SubscriptionId == s.SubscriptionId && u.UsageType == UsageTypes.Data).Sum(u => u.Qty);
            var voice = usage.Where(u => u.SubscriptionId == s.SubscriptionId && u.UsageType == UsageTypes.Voice).Sum(u => u.Qty);
            var estimate = plan.PaymentType == PaymentTypes.Postpaid && s.Status != SubscriptionStatus.Terminated
                ? RatingEngine.Rate(Support.ToRatePlan(plan), data, voice).Total
                : 0m;
            return new PortalSubscriptionDto(Support.ToDto(s, plan), plan.QuotaMb, plan.IncludedMinutes, data, voice, estimate);
        }).ToList();

        var outstanding = await _db.Invoices
            .Where(i => i.CustomerId == customerId && i.Status == InvoiceStatus.Issued)
            .SumAsync(i => i.Total - i.PaidAmount, ct);
        var overdue = await _db.Invoices
            .CountAsync(i => i.CustomerId == customerId && i.Status == InvoiceStatus.Issued && i.DueDate < today, ct);
        var openTickets = await _db.SupportTickets
            .CountAsync(t => t.CustomerId == customerId && (t.Status == TicketStatus.Open || t.Status == TicketStatus.InProgress), ct);

        var invoices = await _db.Invoices.AsNoTracking()
            .Where(i => i.CustomerId == customerId)
            .OrderByDescending(i => i.PeriodStart).ThenByDescending(i => i.InvoiceId)
            .Take(6).ToListAsync(ct);

        var payments = await _db.Payments.AsNoTracking()
            .Where(p => p.CustomerId == customerId)
            .OrderByDescending(p => p.PaidAt)
            .Take(6)
            .Select(p => new PaymentDto(p.PaymentId, p.PaymentType, p.Method, p.Amount, p.PaidAt, p.InvoiceId))
            .ToListAsync(ct);

        return Result<PortalOverviewDto>.Ok(new PortalOverviewDto(
            customer.CustomerNo, customer.FullName, customer.Segment, customer.Phone, customer.GovernorateId,
            portalSubs, outstanding, overdue, openTickets,
            invoices.Select(i => Support.ToListItem(i, customer.FullName, today)).ToList(), payments));
    }

    public async Task<PagedResult<InvoiceListItem>> GetInvoicesAsync(int customerId, int page, int pageSize, CancellationToken ct)
    {
        page = PagedResult<InvoiceListItem>.NormalizePage(page);
        pageSize = PagedResult<InvoiceListItem>.NormalizeSize(pageSize);
        var today = DateTime.UtcNow.Date;

        var name = await _db.Customers.AsNoTracking().Where(c => c.CustomerId == customerId).Select(c => c.FullName).FirstOrDefaultAsync(ct) ?? "";
        var query = _db.Invoices.AsNoTracking().Where(i => i.CustomerId == customerId);

        var total = await query.CountAsync(ct);
        var rows = await query.OrderByDescending(i => i.PeriodStart).ThenByDescending(i => i.InvoiceId)
            .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        return new PagedResult<InvoiceListItem>(rows.Select(i => Support.ToListItem(i, name, today)).ToList(), total, page, pageSize);
    }

    public async Task<IReadOnlyList<TicketDto>> GetTicketsAsync(int customerId, CancellationToken ct)
        => await _db.SupportTickets.AsNoTracking()
            .Where(t => t.CustomerId == customerId)
            .OrderByDescending(t => t.CreatedAt)
            .Take(50)
            .Select(t => new TicketDto(t.TicketId, t.Category, t.Subject, t.Description, t.Status, t.Priority, t.CreatedAt, t.ResolvedAt))
            .ToListAsync(ct);

    public async Task<Result<TicketDto>> CreateTicketAsync(int customerId, CreateTicketRequest r, CancellationToken ct)
    {
        if (!TicketCategories.Contains(r.Category))
            return Result<TicketDto>.BadRequest("Unknown ticket category.");
        if (string.IsNullOrWhiteSpace(r.Subject) || r.Subject.Trim().Length < 3 || r.Subject.Trim().Length > 200)
            return Result<TicketDto>.BadRequest("The subject must be between 3 and 200 characters.");
        if (r.Description is { Length: > 2000 })
            return Result<TicketDto>.BadRequest("The description is too long (2,000 characters at most).");

        if (r.SubscriptionId.HasValue)
        {
            var subId = r.SubscriptionId.Value;
            if (!await _db.Subscriptions.AnyAsync(s => s.SubscriptionId == subId && s.CustomerId == customerId, ct))
                return Result<TicketDto>.BadRequest("That subscription does not belong to your account.");
        }

        var ticket = new SupportTicket
        {
            CustomerId = customerId,
            SubscriptionId = r.SubscriptionId,
            Category = r.Category,
            Subject = r.Subject.Trim(),
            Description = string.IsNullOrWhiteSpace(r.Description) ? null : r.Description.Trim(),
            Status = TicketStatus.Open,
            Priority = "Normal",
            CreatedAt = DateTime.UtcNow
        };
        _db.SupportTickets.Add(ticket);
        _db.Audit(_user, "TicketCreated", "SupportTicket", null, $"{ticket.Category}: {ticket.Subject}");
        await _db.SaveChangesAsync(ct);

        return Result<TicketDto>.Created(new TicketDto(ticket.TicketId, ticket.Category, ticket.Subject, ticket.Description,
            ticket.Status, ticket.Priority, ticket.CreatedAt, ticket.ResolvedAt));
    }
}
