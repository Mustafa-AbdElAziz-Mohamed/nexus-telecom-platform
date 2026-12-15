namespace Nexus.Domain.Logic;

public static class SubscriptionRules
{
    public static bool CanTransition(string from, string to) => (from, to) switch
    {
        (SubscriptionStatus.Active, SubscriptionStatus.Suspended) => true,
        (SubscriptionStatus.Suspended, SubscriptionStatus.Active) => true,
        (SubscriptionStatus.Active, SubscriptionStatus.Terminated) => true,
        (SubscriptionStatus.Suspended, SubscriptionStatus.Terminated) => true,
        _ => false
    };

    /// <summary>A plan can only be changed on a live subscription and only within the same service type.</summary>
    public static bool CanChangePlan(string status, string currentServiceType, string newServiceType)
        => status != SubscriptionStatus.Terminated && string.Equals(currentServiceType, newServiceType, StringComparison.Ordinal);
}

public static class InvoiceRules
{
    public static string EffectiveStatus(string storedStatus, DateTime dueDate, DateTime today)
    {
        if (storedStatus == InvoiceStatus.Paid) return InvoiceStatus.Paid;
        return dueDate.Date < today.Date ? InvoiceStatus.Overdue : InvoiceStatus.Issued;
    }

    public static decimal Outstanding(decimal total, decimal paid) => Math.Max(0m, total - paid);
}
