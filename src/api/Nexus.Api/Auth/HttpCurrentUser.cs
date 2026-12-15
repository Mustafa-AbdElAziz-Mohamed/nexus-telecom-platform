using System.Security.Claims;
using Nexus.Application.Abstractions;

namespace Nexus.Api.Auth;

/// <summary>Reads the signed-in user from the JWT claims of the current request.</summary>
public sealed class HttpCurrentUser : ICurrentUser
{
    private readonly IHttpContextAccessor _accessor;

    public HttpCurrentUser(IHttpContextAccessor accessor) => _accessor = accessor;

    private ClaimsPrincipal? Principal => _accessor.HttpContext?.User;

    public int? UserId => ParseInt(Principal?.FindFirst("sub")?.Value);
    public string? Email => Principal?.FindFirst("email")?.Value;
    public string? Role => Principal?.FindFirst("role")?.Value;
    public int? CustomerId => ParseInt(Principal?.FindFirst("cid")?.Value);

    private static int? ParseInt(string? value) => int.TryParse(value, out var id) ? id : null;
}
