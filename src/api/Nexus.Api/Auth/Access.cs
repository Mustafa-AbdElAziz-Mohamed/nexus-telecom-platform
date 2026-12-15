using Nexus.Domain;

namespace Nexus.Api.Auth;

/// <summary>Role lists used in [Authorize(Roles = ...)]. Admin can do everything.</summary>
public static class Access
{
    public const string BillingTeam = Roles.Admin + "," + Roles.Billing;
    public const string NocTeam = Roles.Admin + "," + Roles.Noc;
    public const string EnterpriseTeam = Roles.Admin + "," + Roles.Enterprise;
}
