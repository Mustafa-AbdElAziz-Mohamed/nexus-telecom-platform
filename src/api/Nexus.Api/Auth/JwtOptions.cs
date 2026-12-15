namespace Nexus.Api.Auth;

public sealed class JwtOptions
{
    public string Key { get; set; } = "";
    public string Issuer { get; set; } = "nexus-telecom-platform";
    public string Audience { get; set; } = "nexus-clients";
    public int ExpiryMinutes { get; set; } = 120;
}
