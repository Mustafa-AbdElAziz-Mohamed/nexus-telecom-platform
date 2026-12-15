using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nexus.Api.Auth;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;

namespace Nexus.Api.Controllers;

[Route("api/noc")]
[Authorize(Roles = Access.NocTeam)]
public sealed class NocController : ApiControllerBase
{
    private readonly INocService _noc;

    public NocController(INocService noc) => _noc = noc;

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard(CancellationToken ct) => Ok(await _noc.GetDashboardAsync(ct));

    [HttpGet("incidents")]
    public async Task<IActionResult> Incidents(
        [FromQuery] string? status, [FromQuery] int? severity, [FromQuery] int? governorateId,
        [FromQuery] string? slaState, [FromQuery] bool activeOnly = false, [FromQuery] string? search = null,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
        => Ok(await _noc.ListIncidentsAsync(new IncidentQuery(status, severity, governorateId, slaState, activeOnly, search, page, pageSize), ct));

    [HttpGet("incidents/{id:int}")]
    public async Task<IActionResult> Incident(int id, CancellationToken ct) => From(await _noc.GetIncidentAsync(id, ct));

    [HttpPost("incidents")]
    public async Task<IActionResult> Create([FromBody] CreateIncidentRequest request, CancellationToken ct)
        => From(await _noc.CreateIncidentAsync(request, ct));

    /// <summary>Assigns a team. Without a team id the dispatcher picks one (skill, region, current load).</summary>
    [HttpPost("incidents/{id:int}/assign")]
    public async Task<IActionResult> Assign(int id, [FromBody] AssignIncidentRequest request, CancellationToken ct)
        => From(await _noc.AssignAsync(id, request, ct));

    [HttpPost("incidents/{id:int}/status")]
    public async Task<IActionResult> Status(int id, [FromBody] ChangeIncidentStatusRequest request, CancellationToken ct)
        => From(await _noc.ChangeStatusAsync(id, request, ct));

    [HttpGet("sites")]
    public async Task<IActionResult> Sites([FromQuery] string? search, [FromQuery] int? governorateId, CancellationToken ct)
        => Ok(await _noc.SearchSitesAsync(search, governorateId, ct));

    [HttpGet("teams")]
    public async Task<IActionResult> Teams([FromQuery] int? governorateId, [FromQuery] string? skill, CancellationToken ct)
        => Ok(await _noc.GetTeamsAsync(governorateId, skill, ct));
}
