using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Nexus.Application;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;
using Nexus.Domain.Entities;
using Nexus.Domain.Logic;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

public sealed class BillingService : IBillingService
{
    private readonly NexusDbContext _db;
    private readonly ICurrentUser _user;

    public BillingService(NexusDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<BillingDashboardDto> GetDashboardAsync(CancellationToken ct)
    {
        var today = DateTime.UtcNow.Date;

        var trendRows = await _db.Invoices.AsNoTracking()
            .GroupBy(i => i.PeriodStart)
            .Select(g => new { Period = g.Key, Count = g.Count(), Billed = g.Sum(x => x.Total), Collected = g.Sum(x => x.PaidAmount) })
            .OrderByDescending(x => x.Period)
            .Take(6)
            .ToListAsync(ct);

        var trend = trendRows
            .OrderBy(x => x.Period)
            .Select(x => new MonthlyRevenuePoint(x.Period, x.Count, x.Billed, x.Collected))
            .ToList();
        var latest = trend.LastOrDefault();

        var overdue = _db.Invoices.Where(i => i.Status == InvoiceStatus.Issued && i.DueDate < today);
        var overdueCount = await overdue.CountAsync(ct);
        var overdueAmount = await overdue.SumAsync(i => i.Total - i.PaidAmount, ct);

        var mixRows = await _db.Subscriptions.AsNoTracking()
            .Where(s => s.Status == SubscriptionStatus.Active)
            .GroupBy(s => s.PlanId)
            .Select(g => new { PlanId = g.Key, Count = g.Count() })
            .ToListAsync(ct);
        var plans = await _db.Plans.AsNoTracking().ToListAsync(ct);
        var mix = mixRows
            .Join(plans, m => m.PlanId, p => p.PlanId, (m, p) => new PlanMixItem(p.Code, p.NameEn, p.NameAr, m.Count))
            .OrderByDescending(x => x.Subscriptions)
            .ToList();

        var billed = latest?.Billed ?? 0m;
        var collected = latest?.Collected ?? 0m;
        var rate = billed > 0 ? Math.Round(collected / billed, 4) : 0m;
        var arpu = latest is { Invoices: > 0 } ? Math.Round(billed / latest.Invoices, 2) : 0m;

        return new BillingDashboardDto(latest?.PeriodStart, billed, collected, rate, overdueAmount, overdueCount,
            arpu, latest?.Invoices ?? 0, trend, mix);
    }

    public async Task<PagedResult<InvoiceListItem>> ListInvoicesAsync(InvoiceQuery q, CancellationToken ct)
    {
        var page = PagedResult<InvoiceListItem>.NormalizePage(q.Page);
        var size = PagedResult<InvoiceListItem>.NormalizeSize(q.PageSize);
        var today = DateTime.UtcNow.Date;

        IQueryable<Invoice> query = _db.Invoices.AsNoTracking();

        switch (q.Status)
        {
            case InvoiceStatus.Paid:
                query = query.Where(i => i.Status == InvoiceStatus.Paid);
                break;
            case InvoiceStatus.Overdue:
                query = query.Where(i => i.Status == InvoiceStatus.Issued && i.DueDate < today);
                break;
            case InvoiceStatus.Issued:
                query = query.Where(i => i.Status == InvoiceStatus.Issued && i.DueDate >= today);
                break;
        }

        if (q.Period.HasValue)
        {
            var p = new DateTime(q.Period.Value.Year, q.Period.Value.Month, 1);
            query = query.Where(i => i.PeriodStart == p);
        }
        if (q.CustomerId.HasValue)
        {
            var cid = q.CustomerId.Value;
            query = query.Where(i => i.CustomerId == cid);
        }
        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var s = q.Search.Trim();
            query = query.Where(i => i.InvoiceNo.StartsWith(s));
        }

        var total = await query.CountAsync(ct);
        var rows = await query
            .OrderByDescending(i => i.PeriodStart).ThenByDescending(i => i.InvoiceId)
            .Skip((page - 1) * size).Take(size)
            .Include(i => i.Customer)
            .ToListAsync(ct);

        var items = rows.Select(i => Support.ToListItem(i, i.Customer?.FullName ?? "", today)).ToList();
        return new PagedResult<InvoiceListItem>(items, total, page, size);
    }

    public Task<Result<InvoiceDetail>> GetInvoiceAsync(int invoiceId, int? ownerCustomerId, CancellationToken ct)
        => LoadInvoiceAsync(invoiceId, ownerCustomerId, ct);

    public async Task<Result<InvoiceDetail>> PayInvoiceAsync(int invoiceId, PayInvoiceRequest r, int? ownerCustomerId, CancellationToken ct)
    {
        if (!Support.PaymentMethods.Contains(r.Method))
            return Result<InvoiceDetail>.BadRequest("Unknown payment method.");

        var invoice = await _db.Invoices.FirstOrDefaultAsync(i => i.InvoiceId == invoiceId, ct);
        if (invoice is null || (ownerCustomerId.HasValue && invoice.CustomerId != ownerCustomerId.Value))
            return Result<InvoiceDetail>.NotFound("Invoice not found.");
        if (invoice.Status == InvoiceStatus.Paid)
            return Result<InvoiceDetail>.Conflict("This invoice is already paid.");

        var now = DateTime.UtcNow;
        var amount = InvoiceRules.Outstanding(invoice.Total, invoice.PaidAmount);

        invoice.Status = InvoiceStatus.Paid;
        invoice.PaidAmount = invoice.Total;
        invoice.PaidAt = now;

        _db.Payments.Add(new Payment
        {
            CustomerId = invoice.CustomerId,
            SubscriptionId = invoice.SubscriptionId,
            InvoiceId = invoice.InvoiceId,
            PaymentType = "Invoice",
            Method = r.Method,
            Amount = amount,
            PaidAt = now
        });
        _db.Audit(_user, "InvoicePaid", "Invoice", invoice.InvoiceNo, $"{amount} via {r.Method}");
        await _db.SaveChangesAsync(ct);

        return await LoadInvoiceAsync(invoiceId, ownerCustomerId, ct);
    }

    public async Task<Result<PaymentDto>> TopUpAsync(TopUpRequest r, int? ownerCustomerId, CancellationToken ct)
    {
        if (!Support.PaymentMethods.Contains(r.Method))
            return Result<PaymentDto>.BadRequest("Unknown payment method.");
        if (r.Amount < 10 || r.Amount > 5000)
            return Result<PaymentDto>.BadRequest("Top-up amount must be between 10 and 5,000.");

        var sub = await _db.Subscriptions.Include(s => s.Plan).FirstOrDefaultAsync(s => s.SubscriptionId == r.SubscriptionId, ct);
        if (sub is null || (ownerCustomerId.HasValue && sub.CustomerId != ownerCustomerId.Value))
            return Result<PaymentDto>.NotFound("Subscription not found.");
        if (sub.Plan?.PaymentType != PaymentTypes.Prepaid)
            return Result<PaymentDto>.BadRequest("Top-ups apply to prepaid subscriptions only.");
        if (sub.Status == SubscriptionStatus.Terminated)
            return Result<PaymentDto>.Conflict("This subscription is terminated.");

        var payment = new Payment
        {
            CustomerId = sub.CustomerId,
            SubscriptionId = sub.SubscriptionId,
            PaymentType = "TopUp",
            Method = r.Method,
            Amount = r.Amount,
            PaidAt = DateTime.UtcNow
        };
        _db.Payments.Add(payment);
        sub.WalletBalance += r.Amount;
        _db.Audit(_user, "WalletTopUp", "Subscription", sub.ServiceNumber, $"{r.Amount} via {r.Method}");
        await _db.SaveChangesAsync(ct);

        return Result<PaymentDto>.Created(new PaymentDto(payment.PaymentId, payment.PaymentType, payment.Method, payment.Amount, payment.PaidAt, null));
    }

    public async Task<Result<BillingRunDto>> RunCycleAsync(RunCycleRequest r, CancellationToken ct)
    {
        var period = new DateTime(r.PeriodStart.Year, r.PeriodStart.Month, 1);
        int runId;

        await _db.EnsureOpenAsync(ct);
        await using (var cmd = _db.CreateCommand("billing.usp_RunBillingCycle", CommandType.StoredProcedure))
        {
            cmd.AddParameter("@PeriodStart", DbType.Date, period);
            cmd.AddParameter("@RunBy", DbType.String, _user.Email ?? "api");

            try
            {
                await using var reader = await cmd.ExecuteReaderAsync(ct);
                if (!await reader.ReadAsync(ct))
                    return Result<BillingRunDto>.Fail(500, "The billing cycle did not return a result.");
                runId = reader.GetInt32(0);
            }
            catch (SqlException ex) when (ex.Number is 50001 or 50002)
            {
                return Result<BillingRunDto>.BadRequest(ex.Message);
            }
        }

        var run = await _db.BillingRuns.AsNoTracking().FirstAsync(x => x.RunId == runId, ct);
        _db.Audit(_user, "BillingCycleRun", "BillingRun", runId.ToString(), $"{period:yyyy-MM}: {run.InvoicesCreated} invoices, total {run.TotalAmount}");
        await _db.SaveChangesAsync(ct);

        return Result<BillingRunDto>.Created(ToDto(run));
    }

    public async Task<IReadOnlyList<BillingRunDto>> GetRunsAsync(CancellationToken ct)
    {
        var runs = await _db.BillingRuns.AsNoTracking().OrderByDescending(x => x.RunId).Take(20).ToListAsync(ct);
        return runs.Select(ToDto).ToList();
    }

    public async Task<Result<RatingSimulationDto>> SimulateAsync(RatingSimulationRequest r, CancellationToken ct)
    {
        if (r.DataMb < 0 || r.VoiceMinutes < 0)
            return Result<RatingSimulationDto>.BadRequest("Usage cannot be negative.");

        var plan = await _db.Plans.AsNoTracking().FirstOrDefaultAsync(p => p.PlanId == r.PlanId, ct);
        if (plan is null) return Result<RatingSimulationDto>.NotFound("Plan not found.");

        var x = RatingEngine.Rate(Support.ToRatePlan(plan), r.DataMb, r.VoiceMinutes);
        return Result<RatingSimulationDto>.Ok(new RatingSimulationDto(plan.Code, plan.PaymentType, x.MonthlyFee,
            x.DataOverageMb, x.VoiceOverageMinutes, x.DataOverageAmount, x.VoiceOverageAmount, x.Subtotal, x.Vat, x.Total));
    }

    public async Task<Result<RevenueAssuranceDto>> GetRevenueAssuranceAsync(DateTime? period, int top, CancellationToken ct)
    {
        DateTime start;
        if (period.HasValue)
        {
            start = new DateTime(period.Value.Year, period.Value.Month, 1);
        }
        else
        {
            var latest = await _db.Invoices.MaxAsync(i => (DateTime?)i.PeriodStart, ct);
            if (latest is null) return Result<RevenueAssuranceDto>.NotFound("There are no invoices yet.");
            start = latest.Value;
        }

        top = Math.Clamp(top, 1, 500);

        const string sql = @"
IF OBJECT_ID('tempdb..#f') IS NOT NULL DROP TABLE #f;
SELECT * INTO #f FROM billing.fn_RevenueAssuranceFindings(@period);
SELECT FindingType, COUNT(*) AS Cnt, SUM(Difference) AS Amt FROM #f GROUP BY FindingType ORDER BY SUM(Difference) DESC;
SELECT TOP (@top) FindingType, SubscriptionId, CustomerId, InvoiceId, ExpectedAmount, BilledAmount, Difference, Detail
FROM #f ORDER BY Difference DESC;
DROP TABLE #f;";

        var summary = new List<RaSummaryItem>();
        var findings = new List<RaFindingDto>();

        await _db.EnsureOpenAsync(ct);
        await using (var cmd = _db.CreateCommand(sql))
        {
            cmd.AddParameter("@period", DbType.Date, start);
            cmd.AddParameter("@top", DbType.Int32, top);

            await using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
                summary.Add(new RaSummaryItem(reader.GetString(0), reader.GetInt32(1), reader.GetDecimal(2)));

            await reader.NextResultAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                findings.Add(new RaFindingDto(
                    reader.GetString(0), reader.GetInt32(1), reader.GetInt32(2),
                    reader.IsDBNull(3) ? null : reader.GetInt32(3),
                    reader.GetDecimal(4), reader.GetDecimal(5), reader.GetDecimal(6), reader.GetString(7)));
            }
        }

        return Result<RevenueAssuranceDto>.Ok(new RevenueAssuranceDto(start, summary, summary.Sum(s => s.Amount), findings));
    }

    private async Task<Result<InvoiceDetail>> LoadInvoiceAsync(int invoiceId, int? ownerCustomerId, CancellationToken ct)
    {
        var inv = await _db.Invoices.AsNoTracking()
            .Include(i => i.Lines)
            .Include(i => i.Customer)
            .Include(i => i.Subscription)
            .FirstOrDefaultAsync(i => i.InvoiceId == invoiceId, ct);

        if (inv is null || (ownerCustomerId.HasValue && inv.CustomerId != ownerCustomerId.Value))
            return Result<InvoiceDetail>.NotFound("Invoice not found.");

        var today = DateTime.UtcNow.Date;
        var outstanding = inv.Status == InvoiceStatus.Paid ? 0m : InvoiceRules.Outstanding(inv.Total, inv.PaidAmount);

        var detail = new InvoiceDetail(
            inv.InvoiceId, inv.InvoiceNo, inv.CustomerId, inv.Customer?.FullName ?? "", inv.SubscriptionId,
            inv.Subscription?.ServiceNumber ?? "", inv.PeriodStart, inv.PeriodEnd, inv.IssueDate, inv.DueDate,
            inv.Subtotal, inv.VatAmount, inv.Total, inv.PaidAmount, outstanding,
            InvoiceRules.EffectiveStatus(inv.Status, inv.DueDate, today), inv.PaidAt,
            inv.Lines.OrderBy(l => l.LineId)
                .Select(l => new InvoiceLineDto(l.LineType, l.Description, l.Quantity, l.UnitPrice, l.Amount))
                .ToList());

        return Result<InvoiceDetail>.Ok(detail);
    }

    private static BillingRunDto ToDto(BillingRun r)
        => new(r.RunId, r.PeriodStart, r.StartedAt, r.FinishedAt, r.InvoicesCreated, r.TotalAmount, r.RunBy);
}
