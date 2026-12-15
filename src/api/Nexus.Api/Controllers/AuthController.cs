using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Nexus.Api.Auth;
using Nexus.Application.Abstractions;
using Nexus.Application.Contracts;

namespace Nexus.Api.Controllers;

[Route("api/auth")]
public sealed class AuthController : ApiControllerBase
{
    private readonly IAuthService _auth;
    private readonly JwtTokenService _tokens;

    public AuthController(IAuthService auth, JwtTokenService tokens)
    {
        _auth = auth;
        _tokens = tokens;
    }

    /// <summary>Signs in and returns a JWT. Limited to 10 attempts per minute per client.</summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrEmpty(request.Password))
            return Problem(detail: "E-mail and password are required.", statusCode: 400, title: "Invalid request");

        var user = await _auth.ValidateCredentialsAsync(request.Email, request.Password, ct);
        if (user is null)
            return Problem(detail: "The e-mail or password is incorrect.", statusCode: 401, title: "Sign-in failed");

        var (token, expires) = _tokens.Create(user);
        return Ok(new LoginResponse(token, expires, user));
    }

    [HttpGet("me")]
    public IActionResult Me()
    {
        int.TryParse(User.FindFirst("sub")?.Value, out var userId);
        int? customerId = int.TryParse(User.FindFirst("cid")?.Value, out var cid) ? cid : null;

        return Ok(new UserInfo(
            userId,
            User.FindFirst("email")?.Value ?? "",
            User.FindFirst("name")?.Value ?? "",
            User.FindFirst("role")?.Value ?? "",
            customerId));
    }
}
