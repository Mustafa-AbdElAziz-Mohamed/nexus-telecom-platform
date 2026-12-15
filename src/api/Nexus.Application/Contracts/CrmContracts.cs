namespace Nexus.Application.Contracts;

public sealed record CustomerQuery(string? Search, string? Segment, string? Status, int? GovernorateId, int Page = 1, int PageSize = 20);

public sealed record CustomerListItem(
    int CustomerId, string CustomerNo, string FullName, string Segment, string? Phone,
    int GovernorateId, string Status, int SubscriptionCount);

public sealed record SubscriptionDto(
    int SubscriptionId, string ServiceNumber, string ServiceType, string Status,
    DateTime ActivatedAt, DateTime? TerminatedAt, int PlanId, string PlanCode, string PlanNameEn,
    string PlanNameAr, string PaymentType, decimal MonthlyFee, decimal WalletBalance);

public sealed record CustomerDetail(
    int CustomerId, string CustomerNo, string FullName, string Segment, string? Email, string? Phone,
    int GovernorateId, string Status, DateTime CreatedAt,
    IReadOnlyList<SubscriptionDto> Subscriptions,
    IReadOnlyList<InvoiceListItem> RecentInvoices,
    int OpenTickets, decimal OutstandingAmount);

public sealed record CreateCustomerRequest(string FullName, string Segment, string? Email, string? Phone, int GovernorateId);

public sealed record CreateSubscriptionRequest(int CustomerId, int PlanId);

public sealed record ChangePlanRequest(int PlanId);

public sealed record ChangeSubscriptionStatusRequest(string Status);
