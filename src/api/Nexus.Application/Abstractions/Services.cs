using Nexus.Application.Contracts;

namespace Nexus.Application.Abstractions;

/// <summary>The signed-in user, resolved from the JWT by the API layer.</summary>
public interface ICurrentUser
{
    int? UserId { get; }
    string? Email { get; }
    string? Role { get; }
    int? CustomerId { get; }
}

public interface IInitializationState
{
    string State { get; }
    string? Detail { get; }
}

public interface IAuthService
{
    Task<UserInfo?> ValidateCredentialsAsync(string email, string password, CancellationToken ct);
}

public interface ILookupService
{
    Task<IReadOnlyList<GovernorateDto>> GetGovernoratesAsync(CancellationToken ct);
    Task<IReadOnlyList<PlanDto>> GetPlansAsync(CancellationToken ct);
    Task<Result<PlanDto>> CreatePlanAsync(CreatePlanRequest request, CancellationToken ct);
    Task<PagedResult<AuditEntryDto>> GetAuditAsync(int page, int pageSize, CancellationToken ct);
}

public interface ICustomerService
{
    Task<PagedResult<CustomerListItem>> ListAsync(CustomerQuery query, CancellationToken ct);
    Task<Result<CustomerDetail>> GetAsync(int customerId, CancellationToken ct);
    Task<Result<CustomerDetail>> CreateAsync(CreateCustomerRequest request, CancellationToken ct);
    Task<Result<SubscriptionDto>> CreateSubscriptionAsync(CreateSubscriptionRequest request, CancellationToken ct);
    Task<Result<SubscriptionDto>> ChangePlanAsync(int subscriptionId, ChangePlanRequest request, CancellationToken ct);
    Task<Result<SubscriptionDto>> ChangeStatusAsync(int subscriptionId, ChangeSubscriptionStatusRequest request, CancellationToken ct);
}

public interface IBillingService
{
    Task<BillingDashboardDto> GetDashboardAsync(CancellationToken ct);
    Task<PagedResult<InvoiceListItem>> ListInvoicesAsync(InvoiceQuery query, CancellationToken ct);
    Task<Result<InvoiceDetail>> GetInvoiceAsync(int invoiceId, int? ownerCustomerId, CancellationToken ct);
    Task<Result<InvoiceDetail>> PayInvoiceAsync(int invoiceId, PayInvoiceRequest request, int? ownerCustomerId, CancellationToken ct);
    Task<Result<PaymentDto>> TopUpAsync(TopUpRequest request, int? ownerCustomerId, CancellationToken ct);
    Task<Result<BillingRunDto>> RunCycleAsync(RunCycleRequest request, CancellationToken ct);
    Task<IReadOnlyList<BillingRunDto>> GetRunsAsync(CancellationToken ct);
    Task<Result<RatingSimulationDto>> SimulateAsync(RatingSimulationRequest request, CancellationToken ct);
    Task<Result<RevenueAssuranceDto>> GetRevenueAssuranceAsync(DateTime? period, int top, CancellationToken ct);
}

public interface INocService
{
    Task<NocDashboardDto> GetDashboardAsync(CancellationToken ct);
    Task<PagedResult<IncidentDto>> ListIncidentsAsync(IncidentQuery query, CancellationToken ct);
    Task<Result<IncidentDto>> GetIncidentAsync(int incidentId, CancellationToken ct);
    Task<Result<IncidentDto>> CreateIncidentAsync(CreateIncidentRequest request, CancellationToken ct);
    Task<Result<IncidentDto>> AssignAsync(int incidentId, AssignIncidentRequest request, CancellationToken ct);
    Task<Result<IncidentDto>> ChangeStatusAsync(int incidentId, ChangeIncidentStatusRequest request, CancellationToken ct);
    Task<IReadOnlyList<SiteDto>> SearchSitesAsync(string? search, int? governorateId, CancellationToken ct);
    Task<IReadOnlyList<TeamDto>> GetTeamsAsync(int? governorateId, string? skill, CancellationToken ct);
}

public interface IEnterpriseService
{
    Task<EnterpriseDashboardDto> GetDashboardAsync(CancellationToken ct);
    Task<IReadOnlyList<FacilityDto>> GetFacilitiesAsync(CancellationToken ct);
    Task<IReadOnlyList<ServiceCatalogDto>> GetCatalogAsync(CancellationToken ct);
    Task<PagedResult<AccountListItem>> ListAccountsAsync(string? search, int page, int pageSize, CancellationToken ct);
    Task<Result<AccountDetail>> GetAccountAsync(int accountId, CancellationToken ct);
    Task<PagedResult<OrderDto>> ListOrdersAsync(OrderQuery query, CancellationToken ct);
    Task<Result<CapacityCheckDto>> CheckCapacityAsync(int facilityId, int serviceId, int quantity, CancellationToken ct);
    Task<Result<OrderDto>> CreateOrderAsync(CreateOrderRequest request, CancellationToken ct);
    Task<Result<OrderDto>> ProvisionOrderAsync(int orderId, CancellationToken ct);
    Task<Result<OrderDto>> CancelOrderAsync(int orderId, CancellationToken ct);
}

public interface IPortalService
{
    Task<Result<PortalOverviewDto>> GetOverviewAsync(int customerId, CancellationToken ct);
    Task<PagedResult<InvoiceListItem>> GetInvoicesAsync(int customerId, int page, int pageSize, CancellationToken ct);
    Task<IReadOnlyList<TicketDto>> GetTicketsAsync(int customerId, CancellationToken ct);
    Task<Result<TicketDto>> CreateTicketAsync(int customerId, CreateTicketRequest request, CancellationToken ct);
}

public interface IDashboardService
{
    Task<ExecutiveDashboardDto> GetExecutiveAsync(CancellationToken ct);
}
