namespace Nexus.Domain.Logic;

public sealed record TeamCandidate(int TeamId, int GovernorateId, string Skill, bool IsAvailable, int ActiveIncidents);

/// <summary>Picks the field team that should take an incident (automatic dispatch).</summary>
public static class TeamSelector
{
    public const int MaxLoad = 6;

    public static string SkillFor(string category) => category switch
    {
        IncidentCategory.FiberCut => "Fiber",
        IncidentCategory.PowerFailure => "Power",
        _ => "Equipment"
    };

    /// <summary>
    /// Rules, in order: the team must be available, have the right skill and be below the load limit.
    /// Teams in the incident's own governorate win; ties go to the team with fewer active incidents.
    /// If nobody in the governorate qualifies, the least loaded team elsewhere is used.
    /// </summary>
    public static TeamCandidate? Pick(IEnumerable<TeamCandidate> teams, int governorateId, string category)
    {
        var skill = SkillFor(category);

        return teams
            .Where(t => t.IsAvailable && t.Skill == skill && t.ActiveIncidents < MaxLoad)
            .OrderBy(t => t.GovernorateId == governorateId ? 0 : 1)
            .ThenBy(t => t.ActiveIncidents)
            .ThenBy(t => t.TeamId)
            .FirstOrDefault();
    }
}
