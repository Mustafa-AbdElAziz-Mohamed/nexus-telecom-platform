namespace Nexus.Domain.Logic;

/// <summary>Allowed status changes for a network incident. Assignment (Open to Assigned) happens through dispatch, not here.</summary>
public static class IncidentWorkflow
{
    public static bool CanTransition(string from, string to) => (from, to) switch
    {
        (IncidentStatus.Assigned, IncidentStatus.InProgress) => true,
        (IncidentStatus.InProgress, IncidentStatus.Resolved) => true,
        (IncidentStatus.Resolved, IncidentStatus.Closed) => true,
        (IncidentStatus.Resolved, IncidentStatus.InProgress) => true, // reopened
        _ => false
    };

    public static bool IsActive(string status)
        => status == IncidentStatus.Open || status == IncidentStatus.Assigned || status == IncidentStatus.InProgress;
}
