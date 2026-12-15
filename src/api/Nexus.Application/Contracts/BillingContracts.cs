namespace Nexus.Application.Contracts;

public sealed record InvoiceQuery(string? Status, DateTime? Period, int? CustomerId, string? Search, int Page = 1, int PageSize = 20);

public sealed record InvoiceListItem(
    int InvoiceId, string InvoiceNo, int CustomerId, string CustomerName, int SubscriptionId,
    DateTime PeriodStart, DateTime IssueDate, DateTime DueDate, decimal Total, decimal PaidAmount, string Status);

public sealed record InvoiceLineDto(string LineType, string Description, decimal Quantity, decimal UnitPrice, decimal Amount);

public sealed record InvoiceDetail(
    int InvoiceId, string InvoiceNo, int CustomerId, string CustomerName, int SubscriptionId, string ServiceNumber,
    DateTime PeriodStart, DateTime PeriodEnd, DateTime IssueDate, DateTime DueDate,
    decimal Subtotal, decimal VatAmount, decimal Total, decimal PaidAmount, decimal Outstanding,
    string Status, DateTime? PaidAt, IReadOnlyList<InvoiceLineDto> Lines);

public sealed record PayInvoiceRequest(string Method);

public sealed record TopUpRequest(int SubscriptionId, decimal Amount, string Method);

public sealed record PaymentDto(long PaymentId, string PaymentType, string Method, decimal Amount, DateTime PaidAt, int? InvoiceId);

public sealed record RunCycleRequest(DateTime PeriodStart);

public sealed record BillingRunDto(int RunId, DateTime PeriodStart, DateTime StartedAt, DateTime? FinishedAt, int InvoicesCreated, decimal TotalAmount, string RunBy);

public sealed record RatingSimulationRequest(int PlanId, decimal DataMb, decimal VoiceMinutes);

public sealed record RatingSimulationDto(
    string PlanCode, string PaymentType, decimal MonthlyFee, decimal DataOverageMb, decimal VoiceOverageMinutes,
    decimal DataOverageAmount, decimal VoiceOverageAmount, decimal Subtotal, decimal Vat, decimal Total);

public sealed record MonthlyRevenuePoint(DateTime PeriodStart, int Invoices, decimal Billed, decimal Collected);

public sealed record PlanMixItem(string PlanCode, string NameEn, string NameAr, int Subscriptions);

public sealed record BillingDashboardDto(
    DateTime? LatestPeriod, decimal BilledLatest, decimal CollectedLatest, decimal CollectionRate,
    decimal OverdueAmount, int OverdueInvoices, decimal Arpu, int Invoices,
    IReadOnlyList<MonthlyRevenuePoint> Trend, IReadOnlyList<PlanMixItem> PlanMix);

public sealed record RaFindingDto(
    string FindingType, int SubscriptionId, int CustomerId, int? InvoiceId,
    decimal ExpectedAmount, decimal BilledAmount, decimal Difference, string Detail);

public sealed record RaSummaryItem(string FindingType, int Count, decimal Amount);

public sealed record RevenueAssuranceDto(
    DateTime PeriodStart, IReadOnlyList<RaSummaryItem> Summary, decimal TotalRecoverable,
    IReadOnlyList<RaFindingDto> Findings);
