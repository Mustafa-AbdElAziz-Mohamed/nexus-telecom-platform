namespace Nexus.Application.Contracts;

public sealed record PortalSubscriptionDto(
    SubscriptionDto Subscription, long QuotaMb, int IncludedMinutes,
    decimal UsedDataMb, decimal UsedVoiceMinutes, decimal EstimatedBill);

public sealed record PortalOverviewDto(
    string CustomerNo, string FullName, string Segment, string? Phone, int GovernorateId,
    IReadOnlyList<PortalSubscriptionDto> Subscriptions,
    decimal OutstandingAmount, int OverdueInvoices, int OpenTickets,
    IReadOnlyList<InvoiceListItem> RecentInvoices, IReadOnlyList<PaymentDto> RecentPayments);

public sealed record TicketDto(
    int TicketId, string Category, string Subject, string? Description, string Status, string Priority,
    DateTime CreatedAt, DateTime? ResolvedAt);

public sealed record CreateTicketRequest(string Category, string Subject, string? Description, int? SubscriptionId);

public sealed record ExecutiveDashboardDto(
    int TotalCustomers, int ActiveSubscriptions, int OpenTickets,
    BillingDashboardDto Billing, NocDashboardDto Noc, EnterpriseDashboardDto Enterprise);
