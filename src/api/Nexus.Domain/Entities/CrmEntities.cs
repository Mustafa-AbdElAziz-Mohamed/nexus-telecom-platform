namespace Nexus.Domain.Entities;

public class Customer
{
    public int CustomerId { get; set; }
    public string CustomerNo { get; set; } = "";
    public string FullName { get; set; } = "";
    public string Segment { get; set; } = "";
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public int GovernorateId { get; set; }
    public string Status { get; set; } = "Active";
    public DateTime CreatedAt { get; set; }

    public Governorate? Governorate { get; set; }
    public List<Subscription> Subscriptions { get; set; } = new();
}

public class Plan
{
    public int PlanId { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public string ServiceType { get; set; } = "";
    public string PaymentType { get; set; } = "";
    public decimal MonthlyFee { get; set; }
    public long QuotaMb { get; set; }
    public int IncludedMinutes { get; set; }
    public decimal OverageRatePerMb { get; set; }
    public decimal OverageRatePerMinute { get; set; }
    public int? SpeedMbps { get; set; }
    public bool IsActive { get; set; }
}

public class Subscription
{
    public int SubscriptionId { get; set; }
    public int CustomerId { get; set; }
    public int PlanId { get; set; }
    public string ServiceNumber { get; set; } = "";
    public string ServiceType { get; set; } = "";
    public string Status { get; set; } = "";
    public DateTime ActivatedAt { get; set; }
    public DateTime? TerminatedAt { get; set; }
    public int GovernorateId { get; set; }
    public int? FiberLineId { get; set; }
    public decimal WalletBalance { get; set; }

    public Customer? Customer { get; set; }
    public Plan? Plan { get; set; }
}

public class SupportTicket
{
    public int TicketId { get; set; }
    public int CustomerId { get; set; }
    public int? SubscriptionId { get; set; }
    public string Category { get; set; } = "";
    public string Subject { get; set; } = "";
    public string? Description { get; set; }
    public string Status { get; set; } = "";
    public string Priority { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public int? IncidentId { get; set; }
}
