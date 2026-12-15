using Microsoft.EntityFrameworkCore;
using Nexus.Application;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;
using Nexus.Domain.Entities;
using Nexus.Domain.Logic;
using Nexus.Infrastructure.Persistence;

namespace Nexus.Infrastructure.Services;

public sealed class NocService : INocService
{
    private static readonly string[] SlaStates = { "OnTrack", "AtRisk", "Breached" };

    private readonly NexusDbContext _db;
    private readonly ICurrentUser _user;

    public NocService(NexusDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<NocDashboardDto> GetDashboardAsync(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var since30 = now.AddDays(-30);
        var since14 = now.Date.AddDays(-13);

        // Active incidents are few (hundreds), so SLA state is computed with the tested domain logic.
        var active = await _db.Incidents.AsNoTracking()
            .Where(i => i.Status == IncidentStatus.Open || i.Status == IncidentStatus.Assigned || i.Status == IncidentStatus.InProgress)
            .Select(i => new { i.Severity, i.OpenedAt, i.SlaMinutes })
            .ToListAsync(ct);

        var states = active.Select(i => SlaCalculator.Evaluate(i.OpenedAt, null, i.SlaMinutes, now)).ToList();
        var breached = states.Count(s => s == SlaState.Breached);
        var atRisk = states.Count(s => s == SlaState.AtRisk);
        var critical = active.Count(i => i.Severity == 1);

        var resolved30 = await _db.Incidents.AsNoTracking()
            .Where(i => i.OpenedAt >= since30 && i.ResolvedAt != null)
            .Select(i => new { i.OpenedAt, i.ResolvedAt, i.SlaMinutes })
            .ToListAsync(ct);

        double mttr = 0, compliance = 0;
        if (resolved30.Count > 0)
        {
            mttr = resolved30.Average(i => (i.ResolvedAt!.Value - i.OpenedAt).TotalMinutes);
            var met = resolved30.Count(i => SlaCalculator.Evaluate(i.OpenedAt, i.ResolvedAt, i.SlaMinutes, now) == SlaState.Met);
            compliance = (double)met / resolved30.Count;
        }

        var byGovRows = await _db.Incidents.AsNoTracking()
            .Where(i => i.OpenedAt >= since30)
            .GroupBy(i => i.Site!.GovernorateId)
            .Select(g => new
            {
                GovernorateId = g.Key,
                Last30 = g.Count(),
                Active = g.Count(x => x.Status == IncidentStatus.Open || x.Status == IncidentStatus.Assigned || x.Status == IncidentStatus.InProgress)
            })
            .ToListAsync(ct);
        var governorates = await _db.Governorates.AsNoTracking().ToListAsync(ct);
        var byGov = governorates
            .GroupJoin(byGovRows, g => g.GovernorateId, r => r.GovernorateId,
                (g, rows) =>
                {
                    var r = rows.FirstOrDefault();
                    return new GovernorateIncidentCount(g.GovernorateId, g.NameEn, g.NameAr, r?.Active ?? 0, r?.Last30 ?? 0);
                })
            .OrderByDescending(x => x.Active).ThenByDescending(x => x.Last30Days)
            .ToList();

        var bySeverity = new[] { 1, 2, 3 }
            .Select(s => new SeverityCount(s, active.Count(i => i.Severity == s)))
            .ToList();

        var recent = await _db.Incidents.AsNoTracking()
            .Where(i => i.OpenedAt >= since14 || (i.ResolvedAt != null && i.ResolvedAt >= since14))
            .Select(i => new { i.OpenedAt, i.ResolvedAt })
            .ToListAsync(ct);
        var trend = Enumerable.Range(0, 14)
            .Select(offset => since14.AddDays(offset).Date)
            .Select(day => new IncidentDayPoint(day,
                recent.Count(i => i.OpenedAt.Date == day),
                recent.Count(i => i.ResolvedAt.HasValue && i.ResolvedAt.Value.Date == day)))
            .ToList();

        var sitesDegraded = await _db.Sites.CountAsync(s => s.Status == "Degraded", ct);
        var sitesOffline = await _db.Sites.CountAsync(s => s.Status == "Offline", ct);
        var linesDown = await _db.FiberLines.CountAsync(l => l.Status == "Down", ct);

        return new NocDashboardDto(active.Count, critical, breached, atRisk, Math.Round(mttr, 1), Math.Round(compliance, 4),
            sitesDegraded, sitesOffline, linesDown, byGov, bySeverity, trend);
    }

    public async Task<PagedResult<IncidentDto>> ListIncidentsAsync(IncidentQuery q, CancellationToken ct)
    {
        var page = PagedResult<IncidentDto>.NormalizePage(q.Page);
        var size = PagedResult<IncidentDto>.NormalizeSize(q.PageSize);
        var now = DateTime.UtcNow;
        var slaFilter = SlaStates.Contains(q.SlaState ?? "") ? q.SlaState : null;
        var activeOnly = q.ActiveOnly || slaFilter != null;

        IQueryable<Incident> query = _db.Incidents.AsNoTracking();

        if (activeOnly)
            query = query.Where(i => i.Status == IncidentStatus.Open || i.Status == IncidentStatus.Assigned || i.Status == IncidentStatus.InProgress);
        else if (!string.IsNullOrWhiteSpace(q.Status))
        {
            var status = q.Status;
            query = query.Where(i => i.Status == status);
        }

        if (q.Severity is >= 1 and <= 3)
        {
            var sev = (byte)q.Severity.Value;
            query = query.Where(i => i.Severity == sev);
        }
        if (q.GovernorateId.HasValue)
        {
            var gov = q.GovernorateId.Value;
            query = query.Where(i => i.Site!.GovernorateId == gov);
        }
        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var s = q.Search.Trim();
            query = query.Where(i => i.IncidentNo.StartsWith(s) || i.Title.Contains(s));
        }

        IOrderedQueryable<Incident> ordered = activeOnly
            ? query.OrderBy(i => i.Severity).ThenBy(i => i.OpenedAt)
            : query.OrderByDescending(i => i.OpenedAt).ThenByDescending(i => i.IncidentId);

        if (slaFilter != null)
        {
            // Active incidents only: filter by SLA state in memory, then page.
            var all = await ordered.Include(i => i.Site).Include(i => i.AssignedTeam).ToListAsync(ct);
            var filtered = all
                .Where(i => SlaCalculator.Evaluate(i.OpenedAt, i.ResolvedAt, i.SlaMinutes, now).ToString() == slaFilter)
                .ToList();
            var pageItems = filtered.Skip((page - 1) * size).Take(size).Select(i => ToDto(i, now)).ToList();
            return new PagedResult<IncidentDto>(pageItems, filtered.Count, page, size);
        }

        var total = await query.CountAsync(ct);
        var rows = await ordered
            .Skip((page - 1) * size).Take(size)
            .Include(i => i.Site).Include(i => i.AssignedTeam)
            .ToListAsync(ct);

        return new PagedResult<IncidentDto>(rows.Select(i => ToDto(i, now)).ToList(), total, page, size);
    }

    public async Task<Result<IncidentDto>> GetIncidentAsync(int incidentId, CancellationToken ct)
    {
        var incident = await LoadAsync(incidentId, ct);
        return incident is null
            ? Result<IncidentDto>.NotFound("Incident not found.")
            : Result<IncidentDto>.Ok(ToDto(incident, DateTime.UtcNow));
    }

    public async Task<Result<IncidentDto>> CreateIncidentAsync(CreateIncidentRequest r, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(r.Title) || r.Title.Trim().Length > 200)
            return Result<IncidentDto>.BadRequest("A title is required (200 characters at most).");
        if (!IncidentCategory.All.Contains(r.Category))
            return Result<IncidentDto>.BadRequest("Unknown incident category.");
        if (r.Severity < 1 || r.Severity > 3)
            return Result<IncidentDto>.BadRequest("Severity must be 1 (critical), 2 (major) or 3 (minor).");

        var site = await _db.Sites.AsNoTracking().FirstOrDefaultAsync(s => s.SiteId == r.SiteId, ct);
        if (site is null) return Result<IncidentDto>.BadRequest("Unknown site.");

        var now = DateTime.UtcNow;
        var incident = new Incident
        {
            IncidentNo = "INC-" + now.ToString("yyMMdd") + "-" + Guid.NewGuid().ToString("N")[..6].ToUpperInvariant(),
            SiteId = site.SiteId,
            Title = r.Title.Trim(),
            Description = string.IsNullOrWhiteSpace(r.Description) ? null : r.Description.Trim(),
            Category = r.Category,
            Severity = (byte)r.Severity,
            Status = IncidentStatus.Open,
            OpenedAt = now,
            SlaMinutes = SlaCalculator.SlaMinutesFor(r.Severity),
            AffectedCustomers = 0
        };

        if (r.AutoAssign)
        {
            var team = await PickTeamAsync(site.GovernorateId, r.Category, ct);
            if (team is not null)
            {
                incident.AssignedTeamId = team.TeamId;
                incident.AssignedAt = now;
                incident.Status = IncidentStatus.Assigned;
            }
        }

        _db.Incidents.Add(incident);
        _db.Audit(_user, "IncidentCreated", "Incident", incident.IncidentNo, $"{incident.Category}, severity {incident.Severity}, {incident.Status}");
        await _db.SaveChangesAsync(ct);

        return await GetIncidentAsync(incident.IncidentId, ct) is { Success: true } ok
            ? Result<IncidentDto>.Created(ok.Value!)
            : Result<IncidentDto>.Fail(500, "The incident was created but could not be loaded.");
    }

    public async Task<Result<IncidentDto>> AssignAsync(int incidentId, AssignIncidentRequest r, CancellationToken ct)
    {
        var incident = await _db.Incidents.Include(i => i.Site).FirstOrDefaultAsync(i => i.IncidentId == incidentId, ct);
        if (incident is null) return Result<IncidentDto>.NotFound("Incident not found.");
        if (!IncidentWorkflow.IsActive(incident.Status))
            return Result<IncidentDto>.Conflict("Only active incidents can be assigned.");

        int teamId;
        if (r.TeamId.HasValue)
        {
            var team = await _db.FieldTeams.AsNoTracking().FirstOrDefaultAsync(t => t.TeamId == r.TeamId.Value, ct);
            if (team is null) return Result<IncidentDto>.BadRequest("Unknown team.");
            if (!team.IsAvailable) return Result<IncidentDto>.Conflict("This team is not available.");
            teamId = team.TeamId;
        }
        else
        {
            var picked = await PickTeamAsync(incident.Site!.GovernorateId, incident.Category, ct);
            if (picked is null) return Result<IncidentDto>.Conflict("No available team with the right skill and capacity.");
            teamId = picked.TeamId;
        }

        incident.AssignedTeamId = teamId;
        incident.AssignedAt = DateTime.UtcNow;
        if (incident.Status == IncidentStatus.Open) incident.Status = IncidentStatus.Assigned;

        _db.Audit(_user, "IncidentAssigned", "Incident", incident.IncidentNo, $"Team {teamId}");
        await _db.SaveChangesAsync(ct);

        return await GetIncidentAsync(incidentId, ct);
    }

    public async Task<Result<IncidentDto>> ChangeStatusAsync(int incidentId, ChangeIncidentStatusRequest r, CancellationToken ct)
    {
        var incident = await _db.Incidents.FirstOrDefaultAsync(i => i.IncidentId == incidentId, ct);
        if (incident is null) return Result<IncidentDto>.NotFound("Incident not found.");

        if (!IncidentWorkflow.CanTransition(incident.Status, r.Status))
            return Result<IncidentDto>.Conflict($"An incident in status {incident.Status} cannot move to {r.Status}.");

        var previous = incident.Status;
        incident.Status = r.Status;
        if (r.Status == IncidentStatus.Resolved) incident.ResolvedAt = DateTime.UtcNow;
        if (previous == IncidentStatus.Resolved && r.Status == IncidentStatus.InProgress) incident.ResolvedAt = null;

        _db.Audit(_user, "IncidentStatusChanged", "Incident", incident.IncidentNo, $"{previous} to {r.Status}");
        await _db.SaveChangesAsync(ct);

        return await GetIncidentAsync(incidentId, ct);
    }

    public async Task<IReadOnlyList<SiteDto>> SearchSitesAsync(string? search, int? governorateId, CancellationToken ct)
    {
        IQueryable<Site> query = _db.Sites.AsNoTracking();
        if (governorateId.HasValue)
        {
            var gov = governorateId.Value;
            query = query.Where(s => s.GovernorateId == gov);
        }
        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            query = query.Where(x => x.Code.StartsWith(s) || x.Name.Contains(s));
        }

        return await query.OrderBy(x => x.SiteId).Take(30)
            .Select(x => new SiteDto(x.SiteId, x.Code, x.Name, x.SiteType, x.GovernorateId, x.Status))
            .ToListAsync(ct);
    }

    public async Task<IReadOnlyList<TeamDto>> GetTeamsAsync(int? governorateId, string? skill, CancellationToken ct)
    {
        IQueryable<FieldTeam> query = _db.FieldTeams.AsNoTracking();
        if (governorateId.HasValue)
        {
            var gov = governorateId.Value;
            query = query.Where(t => t.GovernorateId == gov);
        }
        if (!string.IsNullOrWhiteSpace(skill))
        {
            var sk = skill;
            query = query.Where(t => t.Skill == sk);
        }

        var teams = await query.OrderBy(t => t.GovernorateId).ThenBy(t => t.TeamId).ToListAsync(ct);
        var loads = await LoadsAsync(ct);
        return teams
            .Select(t => new TeamDto(t.TeamId, t.Name, t.GovernorateId, t.Skill, t.IsAvailable, loads.GetValueOrDefault(t.TeamId)))
            .ToList();
    }

    private async Task<Dictionary<int, int>> LoadsAsync(CancellationToken ct)
    {
        var rows = await _db.Incidents.AsNoTracking()
            .Where(i => i.AssignedTeamId != null && (i.Status == IncidentStatus.Assigned || i.Status == IncidentStatus.InProgress))
            .GroupBy(i => i.AssignedTeamId)
            .Select(g => new { TeamId = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        return rows.Where(r => r.TeamId.HasValue).ToDictionary(r => r.TeamId!.Value, r => r.Count);
    }

    private async Task<TeamCandidate?> PickTeamAsync(int governorateId, string category, CancellationToken ct)
    {
        var skill = TeamSelector.SkillFor(category);
        var teams = await _db.FieldTeams.AsNoTracking().Where(t => t.Skill == skill).ToListAsync(ct);
        var loads = await LoadsAsync(ct);

        var candidates = teams
            .Select(t => new TeamCandidate(t.TeamId, t.GovernorateId, t.Skill, t.IsAvailable, loads.GetValueOrDefault(t.TeamId)))
            .ToList();

        return TeamSelector.Pick(candidates, governorateId, category);
    }

    private Task<Incident?> LoadAsync(int id, CancellationToken ct)
        => _db.Incidents.AsNoTracking()
            .Include(i => i.Site).Include(i => i.AssignedTeam)
            .FirstOrDefaultAsync(i => i.IncidentId == id, ct);

    private static IncidentDto ToDto(Incident i, DateTime now)
    {
        var state = SlaCalculator.Evaluate(i.OpenedAt, i.ResolvedAt, i.SlaMinutes, now);
        var remaining = i.ResolvedAt.HasValue ? 0d : Math.Round(SlaCalculator.MinutesRemaining(i.OpenedAt, i.SlaMinutes, now), 1);

        return new IncidentDto(
            i.IncidentId, i.IncidentNo, i.Title, i.Description, i.Category, i.Severity, i.Status,
            i.SiteId, i.Site?.Name ?? "", i.Site?.GovernorateId ?? 0, i.AssignedTeamId, i.AssignedTeam?.Name,
            i.OpenedAt, i.AssignedAt, i.ResolvedAt, SlaCalculator.Deadline(i.OpenedAt, i.SlaMinutes), i.SlaMinutes,
            state.ToString(), remaining, i.AffectedCustomers);
    }
}
