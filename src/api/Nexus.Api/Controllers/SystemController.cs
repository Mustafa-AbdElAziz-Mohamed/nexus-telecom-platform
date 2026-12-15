using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nexus.Api.Auth;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;
using Nexus.Domain;

namespace Nexus.Api.Controllers;

[Route("api")]
public sealed class SystemController : ApiControllerBase
{
    private readonly IInitializationState _init;
    private readonly ILookupService _lookups;
    private readonly IDashboardService _dashboard;

    public SystemController(IInitializationState init, ILookupService lookups, IDashboardService dashboard)
    {
        _init = init;
        _lookups = lookups;
        _dashboard = dashboard;
    }

    /// <summary>Lets the web app show "preparing the database" while the demo data is generated.</summary>
    [HttpGet("system/status")]
    [AllowAnonymous]
    public IActionResult Status() => Ok(new SystemStatusDto(_init.State, _init.Detail));

    [HttpGet("governorates")]
    public async Task<IActionResult> Governorates(CancellationToken ct) => Ok(await _lookups.GetGovernoratesAsync(ct));

    [HttpGet("plans")]
    public async Task<IActionResult> Plans(CancellationToken ct) => Ok(await _lookups.GetPlansAsync(ct));

    [HttpPost("plans")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> CreatePlan([FromBody] CreatePlanRequest request, CancellationToken ct)
        => From(await _lookups.CreatePlanAsync(request, ct));

    [HttpGet("audit")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Audit([FromQuery] int page = 1, [FromQuery] int pageSize = 30, CancellationToken ct = default)
        => Ok(await _lookups.GetAuditAsync(page, pageSize, ct));

    [HttpGet("dashboard/executive")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Executive(CancellationToken ct) => Ok(await _dashboard.GetExecutiveAsync(ct));
}
