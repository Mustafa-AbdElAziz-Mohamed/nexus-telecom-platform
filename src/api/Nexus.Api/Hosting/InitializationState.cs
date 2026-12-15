using Nexus.Application.Abstractions;

namespace Nexus.Api.Hosting;

/// <summary>Tells the web app whether the database is still being created and seeded.</summary>
public sealed class InitializationState : IInitializationState
{
    private volatile string _state = "initializing";
    private volatile string? _detail;

    public string State => _state;
    public string? Detail => _detail;

    public void Set(string state, string? detail = null)
    {
        _detail = detail;
        _state = state;
    }
}
