using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;

namespace Nexus.Api.Controllers;

/// <summary>
/// Customer self-service. The customer id always comes from the JWT, so a customer can only ever
/// see and change their own data, whatever ids are sent in the request.
/// </summary>
[Route("api/portal")]
[Authorize(Roles = Roles.Customer)]
public sealed class PortalController : ApiControllerBase
{
    private readonly IPortalService _portal;
    private readonly IBillingService _billing;
    private readonly ICurrentUser _user;

    public PortalController(IPortalService portal, IBillingService billing, ICurrentUser user)
    {
        _portal = portal;
        _billing = billing;
        _user = user;
    }

    [HttpGet("overview")]
    public async Task<IActionResult> Overview(CancellationToken ct)
        => _user.CustomerId is int cid ? From(await _portal.GetOverviewAsync(cid, ct)) : Forbid();

    [HttpGet("invoices")]
    public async Task<IActionResult> Invoices([FromQuery] int page = 1, [FromQuery] int pageSize = 12, CancellationToken ct = default)
        => _user.CustomerId is int cid ? Ok(await _portal.GetInvoicesAsync(cid, page, pageSize, ct)) : Forbid();

    [HttpGet("invoices/{id:int}")]
    public async Task<IActionResult> Invoice(int id, CancellationToken ct)
        => _user.CustomerId is int cid ? From(await _billing.GetInvoiceAsync(id, cid, ct)) : Forbid();

    [HttpPost("invoices/{id:int}/pay")]
    public async Task<IActionResult> Pay(int id, [FromBody] PayInvoiceRequest request, CancellationToken ct)
        => _user.CustomerId is int cid ? From(await _billing.PayInvoiceAsync(id, request, cid, ct)) : Forbid();

    [HttpPost("topups")]
    public async Task<IActionResult> TopUp([FromBody] TopUpRequest request, CancellationToken ct)
        => _user.CustomerId is int cid ? From(await _billing.TopUpAsync(request, cid, ct)) : Forbid();

    [HttpGet("tickets")]
    public async Task<IActionResult> Tickets(CancellationToken ct)
        => _user.CustomerId is int cid ? Ok(await _portal.GetTicketsAsync(cid, ct)) : Forbid();

    [HttpPost("tickets")]
    public async Task<IActionResult> CreateTicket([FromBody] CreateTicketRequest request, CancellationToken ct)
        => _user.CustomerId is int cid ? From(await _portal.CreateTicketAsync(cid, request, ct)) : Forbid();
}
