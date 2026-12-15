using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nexus.Application;

namespace Nexus.Api.Controllers;

[ApiController]
[Authorize]
public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>Turns a use-case result into an HTTP response (200/201 with a body, or a problem-details error).</summary>
    protected IActionResult From<T>(Result<T> result)
    {
        if (result.Success)
            return result.Status == 201 ? StatusCode(201, result.Value) : Ok(result.Value);

        var title = result.Status switch
        {
            400 => "Invalid request",
            404 => "Not found",
            409 => "Conflict",
            _ => "Request failed"
        };
        return Problem(detail: result.Error, statusCode: result.Status, title: title);
    }
}
