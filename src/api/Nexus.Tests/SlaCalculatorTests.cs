using Nexus.Domain.Logic;

namespace Nexus.Tests;

public class SlaCalculatorTests
{
    private static readonly DateTime Opened = new(2026, 11, 1, 8, 0, 0, DateTimeKind.Utc);

    [Theory]
    [InlineData(1, 240)]
    [InlineData(2, 480)]
    [InlineData(3, 1440)]
    public void Sla_minutes_follow_severity(int severity, int expected)
        => Assert.Equal(expected, SlaCalculator.SlaMinutesFor(severity));

    [Fact]
    public void Open_incident_is_on_track_early_in_the_window()
        => Assert.Equal(SlaState.OnTrack, SlaCalculator.Evaluate(Opened, null, 240, Opened.AddMinutes(60)));

    [Fact]
    public void Open_incident_is_at_risk_after_75_percent_of_the_window()
        => Assert.Equal(SlaState.AtRisk, SlaCalculator.Evaluate(Opened, null, 240, Opened.AddMinutes(180)));

    [Fact]
    public void Open_incident_is_breached_after_the_deadline()
        => Assert.Equal(SlaState.Breached, SlaCalculator.Evaluate(Opened, null, 240, Opened.AddMinutes(241)));

    [Fact]
    public void Resolved_inside_the_window_means_sla_met()
        => Assert.Equal(SlaState.Met, SlaCalculator.Evaluate(Opened, Opened.AddMinutes(200), 240, Opened.AddDays(5)));

    [Fact]
    public void Resolved_after_the_window_means_breached()
        => Assert.Equal(SlaState.Breached, SlaCalculator.Evaluate(Opened, Opened.AddMinutes(300), 240, Opened.AddDays(5)));

    [Fact]
    public void Minutes_remaining_goes_negative_after_the_deadline()
    {
        Assert.Equal(90d, SlaCalculator.MinutesRemaining(Opened, 240, Opened.AddMinutes(150)));
        Assert.True(SlaCalculator.MinutesRemaining(Opened, 240, Opened.AddMinutes(300)) < 0);
    }

    [Fact]
    public void Invalid_sla_window_is_rejected()
        => Assert.Throws<ArgumentOutOfRangeException>(() => SlaCalculator.Evaluate(Opened, null, 0, Opened));
}
