using Nexus.Domain.Logic;

namespace Nexus.Tests;

public class RatingEngineTests
{
    private static RatePlan Fiber200 => new("Postpaid", 480m, 160_000, 0, 0.0005m, 0m);
    private static RatePlan Landline => new("Postpaid", 75m, 0, 200, 0m, 0.20m);

    [Fact]
    public void Usage_within_quota_costs_only_the_monthly_fee_plus_vat()
    {
        var r = RatingEngine.Rate(Fiber200, 100_000m, 0m);

        Assert.Equal(0m, r.DataOverageAmount);
        Assert.Equal(480m, r.Subtotal);
        Assert.Equal(67.20m, r.Vat);
        Assert.Equal(547.20m, r.Total);
    }

    [Fact]
    public void Data_above_quota_is_charged_per_mb()
    {
        // 180,000 MB used, 160,000 MB included -> 20,000 MB * 0.0005 = 10.00
        var r = RatingEngine.Rate(Fiber200, 180_000m, 0m);

        Assert.Equal(20_000m, r.DataOverageMb);
        Assert.Equal(10.00m, r.DataOverageAmount);
        Assert.Equal(490.00m, r.Subtotal);
        Assert.Equal(68.60m, r.Vat);
        Assert.Equal(558.60m, r.Total);
    }

    [Fact]
    public void Voice_above_allowance_is_charged_per_minute()
    {
        // 250 minutes, 200 included -> 50 * 0.20 = 10.00
        var r = RatingEngine.Rate(Landline, 0m, 250m);

        Assert.Equal(50m, r.VoiceOverageMinutes);
        Assert.Equal(10.00m, r.VoiceOverageAmount);
        Assert.Equal(85.00m, r.Subtotal);
        Assert.Equal(11.90m, r.Vat);
        Assert.Equal(96.90m, r.Total);
    }

    [Fact]
    public void Overage_is_rounded_half_away_from_zero_to_two_decimals()
    {
        // 0.0005 * 10 = 0.005 -> 0.01 (not banker's rounding)
        var plan = new RatePlan("Postpaid", 100m, 0, 0, 0.0005m, 0m);
        var r = RatingEngine.Rate(plan, 10m, 0m);

        Assert.Equal(0.01m, r.DataOverageAmount);
    }

    [Fact]
    public void Negative_usage_is_rejected()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => RatingEngine.Rate(Fiber200, -1m, 0m));
        Assert.Throws<ArgumentOutOfRangeException>(() => RatingEngine.Rate(Fiber200, 0m, -1m));
    }
}
