using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

/// <summary>Executive dashboard: one call that combines billing, NOC and enterprise KPIs. Cached for 30 seconds.</summary>
public sealed class DashboardService : IDashboardService
{
    private static readonly TimeSpan CacheTime = TimeSpan.FromSeconds(30);

    private readonly NexusDbContext _db;
    private readonly IBillingService _billing;
    private readonly INocService _noc;
    private readonly IEnterpriseService _enterprise;
    private readonly IMemoryCache _cache;

    public DashboardService(NexusDbContext db, IBillingService billing, INocService noc, IEnterpriseService enterprise, IMemoryCache cache)
    {
        _db = db;
        _billing = billing;
        _noc = noc;
        _enterprise = enterprise;
        _cache = cache;
    }

    public async Task<ExecutiveDashboardDto> GetExecutiveAsync(CancellationToken ct)
    {
        const string key = "dashboard:executive";
        if (_cache.TryGetValue(key, out ExecutiveDashboardDto? cached) && cached is not null) return cached;

        // The services share one DbContext, so the calls run one after another.
        var customers = await _db.Customers.CountAsync(ct);
        var activeSubs = await _db.Subscriptions.CountAsync(s => s.Status == SubscriptionStatus.Active, ct);
        var openTickets = await _db.SupportTickets.CountAsync(t => t.Status == TicketStatus.Open || t.Status == TicketStatus.InProgress, ct);

        var dto = new ExecutiveDashboardDto(customers, activeSubs, openTickets,
            await _billing.GetDashboardAsync(ct),
            await _noc.GetDashboardAsync(ct),
            await _enterprise.GetDashboardAsync(ct));

        _cache.Set(key, dto, CacheTime);
        return dto;
    }
}
