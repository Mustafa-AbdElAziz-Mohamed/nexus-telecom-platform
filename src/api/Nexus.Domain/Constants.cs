namespace Nexus.Domain;

/// <summary>Application roles. They are stored in core.Users.Role and placed in the JWT "role" claim.</summary>
public static class Roles
{
    public const string Admin = "Admin";
    public const string Billing = "Billing";
    public const string Noc = "Noc";
    public const string Enterprise = "Enterprise";
    public const string Customer = "Customer";

    public static readonly string[] All = { Admin, Billing, Noc, Enterprise, Customer };
}

public static class Vat
{
    /// <summary>Egyptian VAT rate used on every invoice.</summary>
    public const decimal Rate = 0.14m;
}

public static class Segments
{
    public const string Residential = "Residential";
    public const string Sme = "SME";
    public const string Corporate = "Corporate";
}

public static class ServiceTypes
{
    public const string Fiber = "Fiber";
    public const string Dsl = "DSL";
    public const string Voice = "Voice";
    public const string Mobile = "Mobile";
}

public static class PaymentTypes
{
    public const string Prepaid = "Prepaid";
    public const string Postpaid = "Postpaid";
}

public static class SubscriptionStatus
{
    public const string Active = "Active";
    public const string Suspended = "Suspended";
    public const string Terminated = "Terminated";
}

public static class InvoiceStatus
{
    public const string Issued = "Issued";
    public const string Paid = "Paid";
    /// <summary>Derived value: an issued invoice whose due date has passed. It is never stored.</summary>
    public const string Overdue = "Overdue";
}

public static class IncidentStatus
{
    public const string Open = "Open";
    public const string Assigned = "Assigned";
    public const string InProgress = "InProgress";
    public const string Resolved = "Resolved";
    public const string Closed = "Closed";

    public static readonly string[] Active = { Open, Assigned, InProgress };
}

public static class IncidentCategory
{
    public const string FiberCut = "FiberCut";
    public const string PowerFailure = "PowerFailure";
    public const string EquipmentFault = "EquipmentFault";
    public const string Congestion = "Congestion";
    public const string Maintenance = "Maintenance";

    public static readonly string[] All = { FiberCut, PowerFailure, EquipmentFault, Congestion, Maintenance };
}

public static class OrderStatus
{
    public const string Requested = "Requested";
    public const string Provisioned = "Provisioned";
    public const string Cancelled = "Cancelled";
}

public static class TicketStatus
{
    public const string Open = "Open";
    public const string InProgress = "InProgress";
    public const string Resolved = "Resolved";
    public const string Closed = "Closed";
}

public static class UsageTypes
{
    public const byte Data = 1;
    public const byte Voice = 2;
}
