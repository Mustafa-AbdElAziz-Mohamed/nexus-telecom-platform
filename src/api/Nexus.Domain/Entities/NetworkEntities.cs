namespace Nexus.Domain.Entities;

public class Site
{
    public int SiteId { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string SiteType { get; set; } = "";
    public int GovernorateId { get; set; }
    public string Status { get; set; } = "Online";

    public Governorate? Governorate { get; set; }
}

public class FiberLine
{
    public int FiberLineId { get; set; }
    public int SiteId { get; set; }
    public string Code { get; set; } = "";
    public int CapacityGbps { get; set; }
    public int PortsTotal { get; set; }
    public int PortsUsed { get; set; }
    public string Status { get; set; } = "Up";
}

public class FieldTeam
{
    public int TeamId { get; set; }
    public string Name { get; set; } = "";
    public int GovernorateId { get; set; }
    public string Skill { get; set; } = "";
    public bool IsAvailable { get; set; }
}

public class Incident
{
    public int IncidentId { get; set; }
    public string IncidentNo { get; set; } = "";
    public int SiteId { get; set; }
    public int? FiberLineId { get; set; }
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string Category { get; set; } = "";
    public byte Severity { get; set; }
    public string Status { get; set; } = "";
    public int? AssignedTeamId { get; set; }
    public DateTime OpenedAt { get; set; }
    public DateTime? AssignedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public int SlaMinutes { get; set; }
    public int AffectedCustomers { get; set; }

    public Site? Site { get; set; }
    public FieldTeam? AssignedTeam { get; set; }
}
