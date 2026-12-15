namespace Nexus.Application.Contracts;

public sealed record FacilityDto(
    int FacilityId, string Code, string Name, int GovernorateId, string Tier,
    int TotalRacks, decimal TotalPowerKw, decimal UsedRacks, decimal UsedPowerKw,
    double RackUtilization, double PowerUtilization, string Health);

public sealed record CategoryRevenue(string Category, decimal Amount);

public sealed record EnterpriseDashboardDto(
    int Accounts, decimal MonthlyRecurringRevenue, int PendingOrders, int ContractsExpiring90Days,
    IReadOnlyList<FacilityDto> Facilities, IReadOnlyList<CategoryRevenue> RevenueByCategory);

public sealed record AccountListItem(
    int AccountId, int CustomerId, string CompanyName, string Industry, string AccountManager,
    DateTime ContractEnd, int ProvisionedOrders, decimal MonthlyRecurring);

public sealed record OrderDto(
    int OrderId, int AccountId, string CompanyName, int ServiceId, string ServiceCode, string ServiceNameEn,
    string ServiceNameAr, string Category, string Unit, int FacilityId, string FacilityName, int Quantity,
    string Status, DateTime RequestedAt, DateTime? ProvisionedAt, decimal MonthlyCharge,
    decimal RacksRequired, decimal PowerRequiredKw, string? Notes);

public sealed record AccountDetail(
    int AccountId, int CustomerId, string CompanyName, string Industry, string AccountManager,
    DateTime ContractStart, DateTime ContractEnd, decimal MonthlyRecurring, IReadOnlyList<OrderDto> Orders);

public sealed record OrderQuery(string? Status, int? FacilityId, int? AccountId, int Page = 1, int PageSize = 20);

public sealed record CreateOrderRequest(int AccountId, int ServiceId, int FacilityId, int Quantity, string? Notes);

public sealed record ServiceCatalogDto(
    int ServiceId, string Code, string NameEn, string NameAr, string Category, string Unit,
    decimal MonthlyUnitPrice, decimal RacksPerUnit, decimal PowerKwPerUnit);

public sealed record CapacityCheckDto(
    bool Allowed, string? Reason, decimal RacksAfter, decimal PowerAfterKw,
    double RackUtilizationAfter, double PowerUtilizationAfter);
