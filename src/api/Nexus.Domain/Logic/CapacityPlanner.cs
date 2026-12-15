namespace Nexus.Domain.Logic;

public sealed record FacilityCapacity(int TotalRacks, decimal TotalPowerKw, decimal UsedRacks, decimal UsedPowerKw);

public sealed record CapacityCheck(bool Allowed, string? Reason, decimal RacksAfter, decimal PowerAfterKw);

/// <summary>Capacity rules for data-center orders: an order is never provisioned beyond racks or power.</summary>
public static class CapacityPlanner
{
    public const double WarningUtilization = 0.80;
    public const double CriticalUtilization = 0.90;

    public static CapacityCheck Check(FacilityCapacity facility, decimal requestedRacks, decimal requestedPowerKw)
    {
        ArgumentNullException.ThrowIfNull(facility);
        if (requestedRacks < 0 || requestedPowerKw < 0)
            throw new ArgumentOutOfRangeException(nameof(requestedRacks), "Requested capacity cannot be negative.");

        var racksAfter = facility.UsedRacks + requestedRacks;
        var powerAfter = facility.UsedPowerKw + requestedPowerKw;

        if (racksAfter > facility.TotalRacks)
            return new CapacityCheck(false, "Not enough free racks in this facility.", racksAfter, powerAfter);

        if (powerAfter > facility.TotalPowerKw)
            return new CapacityCheck(false, "Not enough power capacity in this facility.", racksAfter, powerAfter);

        return new CapacityCheck(true, null, racksAfter, powerAfter);
    }

    public static double Utilization(decimal used, decimal total)
        => total <= 0 ? 0 : (double)(used / total);

    /// <summary>The tighter of rack and power utilization decides the facility's health.</summary>
    public static string Health(double utilization) =>
        utilization >= CriticalUtilization ? "Critical" :
        utilization >= WarningUtilization ? "Warning" : "Healthy";
}
