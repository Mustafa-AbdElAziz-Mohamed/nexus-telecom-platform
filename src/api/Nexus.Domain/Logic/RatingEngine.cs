namespace Nexus.Domain.Logic;

/// <summary>The commercial terms of a plan that matter when rating usage.</summary>
public sealed record RatePlan(
    string PaymentType,
    decimal MonthlyFee,
    long QuotaMb,
    int IncludedMinutes,
    decimal OverageRatePerMb,
    decimal OverageRatePerMinute);

public sealed record RatingResult(
    decimal MonthlyFee,
    decimal DataOverageMb,
    decimal VoiceOverageMinutes,
    decimal DataOverageAmount,
    decimal VoiceOverageAmount,
    decimal Subtotal,
    decimal Vat,
    decimal Total);

/// <summary>
/// Rates one month of usage. The same rules are implemented set-based in
/// billing.usp_RunBillingCycle; keeping them here makes them testable and lets the UI
/// run a "what would this customer pay?" simulation without touching the database.
/// All amounts are rounded to 2 decimals, half away from zero, exactly like SQL Server's ROUND.
/// </summary>
public static class RatingEngine
{
    public static RatingResult Rate(RatePlan plan, decimal dataMb, decimal voiceMinutes)
    {
        ArgumentNullException.ThrowIfNull(plan);
        if (dataMb < 0) throw new ArgumentOutOfRangeException(nameof(dataMb), "Data usage cannot be negative.");
        if (voiceMinutes < 0) throw new ArgumentOutOfRangeException(nameof(voiceMinutes), "Voice minutes cannot be negative.");

        var dataOver = Math.Max(0m, dataMb - plan.QuotaMb);
        var voiceOver = Math.Max(0m, voiceMinutes - plan.IncludedMinutes);

        var dataAmount = Round2(dataOver * plan.OverageRatePerMb);
        var voiceAmount = Round2(voiceOver * plan.OverageRatePerMinute);

        var subtotal = plan.MonthlyFee + dataAmount + voiceAmount;
        var vat = Round2(subtotal * Vat.Rate);

        return new RatingResult(plan.MonthlyFee, dataOver, voiceOver, dataAmount, voiceAmount, subtotal, vat, subtotal + vat);
    }

    public static decimal Round2(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
}
