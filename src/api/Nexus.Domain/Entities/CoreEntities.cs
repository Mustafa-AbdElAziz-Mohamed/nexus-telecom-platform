namespace Nexus.Domain.Entities;

public class Governorate
{
    public int GovernorateId { get; set; }
    public string NameEn { get; set; } = "";
    public string NameAr { get; set; } = "";
}

public class User
{
    public int UserId { get; set; }
    public string Email { get; set; } = "";
    public string FullName { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "";
    public int? CustomerId { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class AuditLog
{
    public long AuditId { get; set; }
    public string? UserEmail { get; set; }
    public string Action { get; set; } = "";
    public string Entity { get; set; } = "";
    public string? EntityId { get; set; }
    public string? Details { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class SeedConfig
{
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
}
