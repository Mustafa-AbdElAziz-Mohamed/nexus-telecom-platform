namespace Nexus.Domain.Logic;

public enum SlaState
{
    OnTrack,
    AtRisk,
    Breached,
    Met
}

/// <summary>SLA rules for network incidents. All timestamps are UTC.</summary>
public static class SlaCalculator
{
    /// <summary>Share of the SLA window after which an open incident is flagged "at risk".</summary>
    public const double RiskThreshold = 0.75;

    public static int SlaMinutesFor(int severity) => severity switch
    {
        1 => 240,   // critical: 4 hours
        2 => 480,   // major: 8 hours
        _ => 1440   // minor: 24 hours
    };

    public static DateTime Deadline(DateTime openedAt, int slaMinutes) => openedAt.AddMinutes(slaMinutes);

    public static SlaState Evaluate(DateTime openedAt, DateTime? resolvedAt, int slaMinutes, DateTime now)
    {
        if (slaMinutes <= 0) throw new ArgumentOutOfRangeException(nameof(slaMinutes));

        if (resolvedAt.HasValue)
        {
            var took = (resolvedAt.Value - openedAt).TotalMinutes;
            return took <= slaMinutes ? SlaState.Met : SlaState.Breached;
        }

        var elapsed = (now - openedAt).TotalMinutes;
        if (elapsed > slaMinutes) return SlaState.Breached;
        return elapsed >= slaMinutes * RiskThreshold ? SlaState.AtRisk : SlaState.OnTrack;
    }

    /// <summary>Minutes left before the deadline. Negative once the SLA is breached.</summary>
    public static double MinutesRemaining(DateTime openedAt, int slaMinutes, DateTime now)
        => (Deadline(openedAt, slaMinutes) - now).TotalMinutes;
}
