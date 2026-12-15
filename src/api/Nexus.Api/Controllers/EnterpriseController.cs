using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nexus.Api.Auth;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;

namespace Nexus.Api.Controllers;

[Route("api/enterprise")]
[Authorize(Roles = Access.EnterpriseTeam)]
public sealed class EnterpriseController : ApiControllerBase
{
    private readonly IEnterpriseService _enterprise;

    public EnterpriseController(IEnterpriseService enterprise) => _enterprise = enterprise;

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard(CancellationToken ct) => Ok(await _enterprise.GetDashboardAsync(ct));

    [HttpGet("facilities")]
    public async Task<IActionResult> Facilities(CancellationToken ct) => Ok(await _enterprise.GetFacilitiesAsync(ct));

    [HttpGet("catalog")]
    public async Task<IActionResult> Catalog(CancellationToken ct) => Ok(await _enterprise.GetCatalogAsync(ct));

    [HttpGet("accounts")]
    public async Task<IActionResult> Accounts([FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
        => Ok(await _enterprise.ListAccountsAsync(search, page, pageSize, ct));

    [HttpGet("accounts/{id:int}")]
    public async Task<IActionResult> Account(int id, CancellationToken ct) => From(await _enterprise.GetAccountAsync(id, ct));

    [HttpGet("orders")]
    public async Task<IActionResult> Orders(
        [FromQuery] string? status, [FromQuery] int? facilityId, [FromQuery] int? accountId,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
        => Ok(await _enterprise.ListOrdersAsync(new OrderQuery(status, facilityId, accountId, page, pageSize), ct));

    /// <summary>Shows what a facility would look like after an order, before the order is placed.</summary>
    [HttpGet("capacity-check")]
    public async Task<IActionResult> CapacityCheck([FromQuery] int facilityId, [FromQuery] int serviceId, [FromQuery] int quantity, CancellationToken ct)
        => From(await _enterprise.CheckCapacityAsync(facilityId, serviceId, quantity, ct));

    [HttpPost("orders")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequest request, CancellationToken ct)
        => From(await _enterprise.CreateOrderAsync(request, ct));

    /// <summary>Provisions an order. Refused when the facility would exceed its racks or power.</summary>
    [HttpPost("orders/{id:int}/provision")]
    public async Task<IActionResult> Provision(int id, CancellationToken ct) => From(await _enterprise.ProvisionOrderAsync(id, ct));

    [HttpPost("orders/{id:int}/cancel")]
    public async Task<IActionResult> Cancel(int id, CancellationToken ct) => From(await _enterprise.CancelOrderAsync(id, ct));
}
