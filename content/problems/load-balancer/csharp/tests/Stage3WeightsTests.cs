using System.ComponentModel;
using Xunit;

[DisplayName("Stage 3: weights")]
public class Stage3WeightsTests
{
    [Fact(DisplayName = "spreads a heavy backend out instead of sending it a burst")]
    public void SpreadsAHeavyBackendOut()
    {
        var balancer = new LoadBalancer([new Backend("a", 5), new Backend("b", 1), new Backend("c", 1)]);

        Assert.Equal(new[] { "a", "a", "b", "a", "c", "a", "a", "a", "a", "b", "a", "c", "a", "a" }, Picks.Take(balancer, 14));
    }

    [Fact(DisplayName = "gives each backend its share of the calls")]
    public void GivesEachBackendItsShare()
    {
        var balancer = new LoadBalancer([new Backend("a", 3), new Backend("b", 2), new Backend("c", 1)]);

        Assert.Equal(Picks.Shares(("a", 300), ("b", 200), ("c", 100)), Picks.Count(balancer, 600));
    }

    [Fact(DisplayName = "shares the calls among the backends that are up")]
    public void SharesAmongBackendsThatAreUp()
    {
        var balancer = new LoadBalancer([new Backend("a", 3), new Backend("b", 2), new Backend("c", 1)]);

        balancer.MarkDown("a");

        Assert.Equal(Picks.Shares(("b", 200), ("c", 100)), Picks.Count(balancer, 300));
    }

    [Fact(DisplayName = "treats equal weights as plain round robin")]
    public void TreatsEqualWeightsAsRoundRobin()
    {
        var balancer = new LoadBalancer([new Backend("a", 2), new Backend("b", 2), new Backend("c", 2)]);

        Assert.Equal(new[] { "a", "b", "c", "a", "b", "c" }, Picks.Take(balancer, 6));
    }
}
