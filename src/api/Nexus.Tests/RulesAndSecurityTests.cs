using Nexus.Application.Security;
using Nexus.Domain;
using Nexus.Domain.Logic;

namespace Nexus.Tests;

public class SubscriptionRulesTests
{
    [Theory]
    [InlineData("Active", "Suspended", true)]
    [InlineData("Suspended", "Active", true)]
    [InlineData("Active", "Terminated", true)]
    [InlineData("Suspended", "Terminated", true)]
    [InlineData("Terminated", "Active", false)]
    [InlineData("Active", "Active", false)]
    public void Status_transitions(string from, string to, bool allowed)
        => Assert.Equal(allowed, SubscriptionRules.CanTransition(from, to));

    [Fact]
    public void Plan_change_requires_a_live_subscription_and_the_same_service_type()
    {
        Assert.True(SubscriptionRules.CanChangePlan("Active", "Fiber", "Fiber"));
        Assert.False(SubscriptionRules.CanChangePlan("Terminated", "Fiber", "Fiber"));
        Assert.False(SubscriptionRules.CanChangePlan("Active", "Fiber", "Mobile"));
    }
}

public class InvoiceRulesTests
{
    private static readonly DateTime Today = new(2026, 11, 20);

    [Fact]
    public void Paid_invoice_stays_paid()
        => Assert.Equal(InvoiceStatus.Paid, InvoiceRules.EffectiveStatus("Paid", Today.AddDays(-30), Today));

    [Fact]
    public void Unpaid_invoice_past_its_due_date_is_overdue()
        => Assert.Equal(InvoiceStatus.Overdue, InvoiceRules.EffectiveStatus("Issued", Today.AddDays(-1), Today));

    [Fact]
    public void Unpaid_invoice_due_today_is_still_issued()
        => Assert.Equal(InvoiceStatus.Issued, InvoiceRules.EffectiveStatus("Issued", Today, Today));

    [Fact]
    public void Outstanding_never_goes_below_zero()
    {
        Assert.Equal(40m, InvoiceRules.Outstanding(100m, 60m));
        Assert.Equal(0m, InvoiceRules.Outstanding(100m, 120m));
    }
}

public class PasswordHasherTests
{
    // Hash of the demo password as stored by database/02_reference_data.sql
    private const string DemoHash = "PBKDF2-SHA256$210000$o/laXaIsz29QYI9LuZsufA==$L/cqoBlw7kd/UHEwqKILRp5/ODxnqQOG7g20uUc3hww=";

    [Fact]
    public void Demo_password_matches_the_seeded_hash()
        => Assert.True(PasswordHasher.Verify("Nexus@2026", DemoHash));

    [Fact]
    public void Wrong_password_is_rejected()
        => Assert.False(PasswordHasher.Verify("nexus@2026", DemoHash));

    [Fact]
    public void Hash_and_verify_round_trip_with_a_random_salt()
    {
        var a = PasswordHasher.Hash("correct horse", iterations: 1000);
        var b = PasswordHasher.Hash("correct horse", iterations: 1000);

        Assert.True(a != b);
        Assert.True(PasswordHasher.Verify("correct horse", a));
        Assert.False(PasswordHasher.Verify("battery staple", a));
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-a-hash")]
    [InlineData("PBKDF2-SHA256$abc$xx$yy")]
    public void Malformed_hashes_never_verify(string stored)
        => Assert.False(PasswordHasher.Verify("Nexus@2026", stored));
}

public class IncidentWorkflowTests
{
    [Theory]
    [InlineData("Assigned", "InProgress", true)]
    [InlineData("InProgress", "Resolved", true)]
    [InlineData("Resolved", "Closed", true)]
    [InlineData("Resolved", "InProgress", true)]
    [InlineData("Open", "InProgress", false)]
    [InlineData("Open", "Resolved", false)]
    [InlineData("Closed", "InProgress", false)]
    public void Status_transitions(string from, string to, bool allowed)
        => Assert.Equal(allowed, IncidentWorkflow.CanTransition(from, to));

    [Theory]
    [InlineData("Open", true)]
    [InlineData("Assigned", true)]
    [InlineData("InProgress", true)]
    [InlineData("Resolved", false)]
    [InlineData("Closed", false)]
    public void Active_statuses(string status, bool active)
        => Assert.Equal(active, IncidentWorkflow.IsActive(status));
}
