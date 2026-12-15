using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nexus.Api.Auth;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;

namespace Nexus.Api.Controllers;

[Route("api/billing")]
[Authorize(Roles = Access.BillingTeam)]
public sealed class BillingController : ApiControllerBase
{
    private readonly IBillingService _billing;

    public BillingController(IBillingService billing) => _billing = billing;

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard(CancellationToken ct) => Ok(await _billing.GetDashboardAsync(ct));

    [HttpGet("invoices")]
    public async Task<IActionResult> Invoices(
        [FromQuery] string? status, [FromQuery] DateTime? period, [FromQuery] int? customerId, [FromQuery] string? search,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
        => Ok(await _billing.ListInvoicesAsync(new InvoiceQuery(status, period, customerId, search, page, pageSize), ct));

    [HttpGet("invoices/{id:int}")]
    public async Task<IActionResult> Invoice(int id, CancellationToken ct) => From(await _billing.GetInvoiceAsync(id, null, ct));

    [HttpPost("invoices/{id:int}/pay")]
    public async Task<IActionResult> Pay(int id, [FromBody] PayInvoiceRequest request, CancellationToken ct)
        => From(await _billing.PayInvoiceAsync(id, request, null, ct));

    [HttpPost("topups")]
    public async Task<IActionResult> TopUp([FromBody] TopUpRequest request, CancellationToken ct)
        => From(await _billing.TopUpAsync(request, null, ct));

    /// <summary>Rates one closed month of usage and issues the postpaid invoices (set-based, runs inside SQL Server).</summary>
    [HttpPost("cycles")]
    public async Task<IActionResult> RunCycle([FromBody] RunCycleRequest request, CancellationToken ct)
        => From(await _billing.RunCycleAsync(request, ct));

    [HttpGet("cycles")]
    public async Task<IActionResult> Cycles(CancellationToken ct) => Ok(await _billing.GetRunsAsync(ct));

    [HttpPost("rating/simulate")]
    public async Task<IActionResult> Simulate([FromBody] RatingSimulationRequest request, CancellationToken ct)
        => From(await _billing.SimulateAsync(request, ct));

    /// <summary>Finds revenue leakage for a billing period (defaults to the latest one).</summary>
    [HttpGet("revenue-assurance")]
    public async Task<IActionResult> RevenueAssurance([FromQuery] DateTime? period, [FromQuery] int top = 100, CancellationToken ct = default)
        => From(await _billing.GetRevenueAssuranceAsync(period, top, ct));
}
