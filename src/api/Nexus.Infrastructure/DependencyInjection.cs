using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Nexus.Application.Abstractions;
using Nexus.Infrastructure.Persistence;
using Nexus.Infrastructure.Services;

namespace Nexus.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddNexusInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Nexus")
            ?? throw new InvalidOperationException("Connection string 'Nexus' is missing.");

        services.AddMemoryCache();
        services.AddDbContext<NexusDbContext>(options =>
            options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure(3)));

        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ILookupService, LookupService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IBillingService, BillingService>();
        services.AddScoped<INocService, NocService>();
        services.AddScoped<IEnterpriseService, EnterpriseService>();
        services.AddScoped<IPortalService, PortalService>();
        services.AddScoped<IDashboardService, DashboardService>();

        return services;
    }
}
