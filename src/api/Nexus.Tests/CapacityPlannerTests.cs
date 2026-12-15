using Nexus.Domain.Logic;

namespace Nexus.Tests;

public class CapacityPlannerTests
{
    private static readonly FacilityCapacity Facility = new(TotalRacks: 100, TotalPowerKw: 700m, UsedRacks: 80m, UsedPowerKw: 500m);

    [Fact]
    public void Order_that_fits_is_allowed()
    {
        var check = CapacityPlanner.Check(Facility, requestedRacks: 10m, requestedPowerKw: 50m);

        Assert.True(check.Allowed);
        Assert.Null(check.Reason);
        Assert.Equal(90m, check.RacksAfter);
        Assert.Equal(550m, check.PowerAfterKw);
    }

    [Fact]
    public void Order_beyond_free_racks_is_rejected()
    {
        var check = CapacityPlanner.Check(Facility, 21m, 10m);

        Assert.False(check.Allowed);
        Assert.NotNull(check.Reason);
    }

    [Fact]
    public void Order_beyond_power_is_rejected_even_if_racks_fit()
    {
        var check = CapacityPlanner.Check(Facility, 5m, 250m);

        Assert.False(check.Allowed);
        Assert.Equal("Not enough power capacity in this facility.", check.Reason);
    }

    [Fact]
    public void Filling_the_facility_exactly_is_allowed()
        => Assert.True(CapacityPlanner.Check(Facility, 20m, 200m).Allowed);

    [Theory]
    [InlineData(0.50, "Healthy")]
    [InlineData(0.80, "Warning")]
    [InlineData(0.89, "Warning")]
    [InlineData(0.90, "Critical")]
    [InlineData(0.99, "Critical")]
    public void Health_follows_utilization_thresholds(double utilization, string expected)
        => Assert.Equal(expected, CapacityPlanner.Health(utilization));

    [Fact]
    public void Utilization_of_an_empty_facility_is_zero()
        => Assert.Equal(0d, CapacityPlanner.Utilization(10m, 0m));
}
