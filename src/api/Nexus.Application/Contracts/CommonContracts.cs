namespace Nexus.Application.Contracts;

public sealed record LoginRequest(string Email, string Password);

public sealed record UserInfo(int UserId, string Email, string FullName, string Role, int? CustomerId);

public sealed record LoginResponse(string Token, DateTime ExpiresAt, UserInfo User);

public sealed record SystemStatusDto(string State, string? Detail);

public sealed record GovernorateDto(int GovernorateId, string NameEn, string NameAr);

public sealed record AuditEntryDto(long AuditId, string? UserEmail, string Action, string Entity, string? EntityId, string? Details, DateTime CreatedAt);

public sealed record PlanDto(
    int PlanId, string Code, string NameEn, string NameAr, string ServiceType, string PaymentType,
    decimal MonthlyFee, long QuotaMb, int IncludedMinutes, decimal OverageRatePerMb,
    decimal OverageRatePerMinute, int? SpeedMbps, bool IsActive);

public sealed record CreatePlanRequest(
    string Code, string NameEn, string NameAr, string ServiceType, string PaymentType,
    decimal MonthlyFee, long QuotaMb, int IncludedMinutes, decimal OverageRatePerMb,
    decimal OverageRatePerMinute, int? SpeedMbps);
