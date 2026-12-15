using Nexus.Domain;
using Nexus.Domain.Logic;

namespace Nexus.Tests;

public class TeamSelectorTests
{
    private static readonly TeamCandidate[] Teams =
    {
        new(1, GovernorateId: 1, Skill: "Fiber", IsAvailable: true,  ActiveIncidents: 4),
        new(2, GovernorateId: 1, Skill: "Fiber", IsAvailable: true,  ActiveIncidents: 1),
        new(3, GovernorateId: 2, Skill: "Fiber", IsAvailable: true,  ActiveIncidents: 0),
        new(4, GovernorateId: 1, Skill: "Power", IsAvailable: true,  ActiveIncidents: 0),
        new(5, GovernorateId: 1, Skill: "Fiber", IsAvailable: false, ActiveIncidents: 0),
    };

    [Theory]
    [InlineData(IncidentCategory.FiberCut, "Fiber")]
    [InlineData(IncidentCategory.PowerFailure, "Power")]
    [InlineData(IncidentCategory.EquipmentFault, "Equipment")]
    [InlineData(IncidentCategory.Congestion, "Equipment")]
    [InlineData(IncidentCategory.Maintenance, "Equipment")]
    public void Category_maps_to_the_required_skill(string category, string skill)
        => Assert.Equal(skill, TeamSelector.SkillFor(category));

    [Fact]
    public void Prefers_a_team_in_the_same_governorate_with_the_lowest_load()
    {
        var team = TeamSelector.Pick(Teams, governorateId: 1, IncidentCategory.FiberCut);

        Assert.NotNull(team);
        Assert.Equal(2, team!.TeamId);
    }

    [Fact]
    public void Skips_unavailable_teams()
    {
        var onlyUnavailable = new[] { new TeamCandidate(5, 1, "Fiber", false, 0) };
        Assert.Null(TeamSelector.Pick(onlyUnavailable, 1, IncidentCategory.FiberCut));
    }

    [Fact]
    public void Skips_teams_at_the_load_limit_and_falls_back_to_another_governorate()
    {
        var teams = new[]
        {
            new TeamCandidate(1, 1, "Fiber", true, TeamSelector.MaxLoad),
            new TeamCandidate(3, 2, "Fiber", true, 2),
        };

        var team = TeamSelector.Pick(teams, 1, IncidentCategory.FiberCut);

        Assert.NotNull(team);
        Assert.Equal(3, team!.TeamId);
    }

    [Fact]
    public void Returns_null_when_nobody_has_the_skill()
        => Assert.Null(TeamSelector.Pick(Teams, 1, IncidentCategory.EquipmentFault));
}
