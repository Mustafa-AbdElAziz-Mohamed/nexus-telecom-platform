using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nexus.Api.Auth;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;

namespace Nexus.Api.Controllers;

[Route("api")]
[Authorize(Roles = Access.BillingTeam)]
public sealed class CustomersController : ApiControllerBase
{
    private readonly ICustomerService _customers;

    public CustomersController(ICustomerService customers) => _customers = customers;

    [HttpGet("customers")]
    public async Task<IActionResult> List(
        [FromQuery] string? search, [FromQuery] string? segment, [FromQuery] string? status,
        [FromQuery] int? governorateId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
        => Ok(await _customers.ListAsync(new CustomerQuery(search, segment, status, governorateId, page, pageSize), ct));

    [HttpGet("customers/{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct) => From(await _customers.GetAsync(id, ct));

    [HttpPost("customers")]
    public async Task<IActionResult> Create([FromBody] CreateCustomerRequest request, CancellationToken ct)
        => From(await _customers.CreateAsync(request, ct));

    [HttpPost("subscriptions")]
    public async Task<IActionResult> CreateSubscription([FromBody] CreateSubscriptionRequest request, CancellationToken ct)
        => From(await _customers.CreateSubscriptionAsync(request, ct));

    [HttpPut("subscriptions/{id:int}/plan")]
    public async Task<IActionResult> ChangePlan(int id, [FromBody] ChangePlanRequest request, CancellationToken ct)
        => From(await _customers.ChangePlanAsync(id, request, ct));

    [HttpPut("subscriptions/{id:int}/status")]
    public async Task<IActionResult> ChangeStatus(int id, [FromBody] ChangeSubscriptionStatusRequest request, CancellationToken ct)
        => From(await _customers.ChangeStatusAsync(id, request, ct));
}
