using Microsoft.EntityFrameworkCore;
using Nexus.Application;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;
using Nexus.Domain.Entities;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

public sealed class LookupService : ILookupService
{
    private static readonly string[] ServiceTypeList = { ServiceTypes.Fiber, ServiceTypes.Dsl, ServiceTypes.Voice, ServiceTypes.Mobile };
    private static readonly string[] PaymentTypeList = { PaymentTypes.Prepaid, PaymentTypes.Postpaid };

    private readonly NexusDbContext _db;
    private readonly ICurrentUser _user;

    public LookupService(NexusDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<IReadOnlyList<GovernorateDto>> GetGovernoratesAsync(CancellationToken ct)
        => await _db.Governorates.AsNoTracking()
            .OrderBy(g => g.GovernorateId)
            .Select(g => new GovernorateDto(g.GovernorateId, g.NameEn, g.NameAr))
            .ToListAsync(ct);

    public async Task<IReadOnlyList<PlanDto>> GetPlansAsync(CancellationToken ct)
    {
        var plans = await _db.Plans.AsNoTracking().OrderBy(p => p.ServiceType).ThenBy(p => p.MonthlyFee).ToListAsync(ct);
        return plans.Select(Support.ToDto).ToList();
    }

    public async Task<Result<PlanDto>> CreatePlanAsync(CreatePlanRequest r, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(r.Code) || r.Code.Trim().Length > 30)
            return Result<PlanDto>.BadRequest("Plan code is required (30 characters at most).");
        if (string.IsNullOrWhiteSpace(r.NameEn) || string.IsNullOrWhiteSpace(r.NameAr))
            return Result<PlanDto>.BadRequest("Plan name is required in English and Arabic.");
        if (!ServiceTypeList.Contains(r.ServiceType))
            return Result<PlanDto>.BadRequest("Unknown service type.");
        if (!PaymentTypeList.Contains(r.PaymentType))
            return Result<PlanDto>.BadRequest("Payment type must be Prepaid or Postpaid.");
        if (r.MonthlyFee < 0 || r.QuotaMb < 0 || r.IncludedMinutes < 0 || r.OverageRatePerMb < 0 || r.OverageRatePerMinute < 0)
            return Result<PlanDto>.BadRequest("Fees, quotas and rates cannot be negative.");

        var code = r.Code.Trim().ToUpperInvariant();
        if (await _db.Plans.AnyAsync(p => p.Code == code, ct))
            return Result<PlanDto>.Conflict("A plan with this code already exists.");

        var plan = new Plan
        {
            Code = code,
            NameEn = r.NameEn.Trim(),
            NameAr = r.NameAr.Trim(),
            ServiceType = r.ServiceType,
            PaymentType = r.PaymentType,
            MonthlyFee = r.MonthlyFee,
            QuotaMb = r.QuotaMb,
            IncludedMinutes = r.IncludedMinutes,
            OverageRatePerMb = r.OverageRatePerMb,
            OverageRatePerMinute = r.OverageRatePerMinute,
            SpeedMbps = r.SpeedMbps,
            IsActive = true
        };
        _db.Plans.Add(plan);
        _db.Audit(_user, "PlanCreated", "Plan", code, $"{plan.NameEn} ({plan.PaymentType}) fee {plan.MonthlyFee}");
        await _db.SaveChangesAsync(ct);

        return Result<PlanDto>.Created(Support.ToDto(plan));
    }

    public async Task<PagedResult<AuditEntryDto>> GetAuditAsync(int page, int pageSize, CancellationToken ct)
    {
        page = PagedResult<AuditEntryDto>.NormalizePage(page);
        pageSize = PagedResult<AuditEntryDto>.NormalizeSize(pageSize);

        var total = await _db.AuditLogs.CountAsync(ct);
        var items = await _db.AuditLogs.AsNoTracking()
            .OrderByDescending(a => a.AuditId)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(a => new AuditEntryDto(a.AuditId, a.UserEmail, a.Action, a.Entity, a.EntityId, a.Details, a.CreatedAt))
            .ToListAsync(ct);

        return new PagedResult<AuditEntryDto>(items, total, page, pageSize);
    }
}
