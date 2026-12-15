namespace Nexus.Application.Contracts;

public sealed record IncidentQuery(
    string? Status, int? Severity, int? GovernorateId, string? SlaState, bool ActiveOnly, string? Search,
    int Page = 1, int PageSize = 20);

public sealed record IncidentDto(
    int IncidentId, string IncidentNo, string Title, string? Description, string Category, int Severity, string Status,
    int SiteId, string SiteName, int GovernorateId, int? TeamId, string? TeamName,
    DateTime OpenedAt, DateTime? AssignedAt, DateTime? ResolvedAt, DateTime SlaDeadline, int SlaMinutes,
    string SlaState, double MinutesRemaining, int AffectedCustomers);

public sealed record CreateIncidentRequest(int SiteId, string Title, string? Description, string Category, int Severity, bool AutoAssign);

public sealed record AssignIncidentRequest(int? TeamId);

public sealed record ChangeIncidentStatusRequest(string Status);

public sealed record SiteDto(int SiteId, string Code, string Name, string SiteType, int GovernorateId, string Status);

public sealed record TeamDto(int TeamId, string Name, int GovernorateId, string Skill, bool IsAvailable, int ActiveIncidents);

public sealed record GovernorateIncidentCount(int GovernorateId, string NameEn, string NameAr, int Active, int Last30Days);

public sealed record SeverityCount(int Severity, int Active);

public sealed record IncidentDayPoint(DateTime Day, int Opened, int Resolved);

public sealed record NocDashboardDto(
    int ActiveIncidents, int Critical, int Breached, int AtRisk, double MttrMinutes, double SlaCompliance30d,
    int SitesDegraded, int SitesOffline, int FiberLinesDown,
    IReadOnlyList<GovernorateIncidentCount> ByGovernorate,
    IReadOnlyList<SeverityCount> BySeverity,
    IReadOnlyList<IncidentDayPoint> Trend);
