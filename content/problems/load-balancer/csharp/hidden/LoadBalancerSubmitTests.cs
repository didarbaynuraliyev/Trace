using System.ComponentModel;
using Xunit;

[DisplayName("Submit checks")]
public class LoadBalancerSubmitTests
{
    [Fact(DisplayName = "never hands out a heavy backend that is down")]
    public void NeverHandsOutAHeavyBackendThatIsDown()
    {
        var balancer = new LoadBalancer([new Backend("a", 10), new Backend("b", 1)]);
        Picks.Take(balancer, 5);

        balancer.MarkDown("a");

        Assert.Equal(new[] { "b", "b", "b" }, Picks.Take(balancer, 3));
    }

    [Fact(DisplayName = "comes back after the only backend was down")]
    public void ComesBackAfterTheOnlyBackendWasDown()
    {
        var balancer = new LoadBalancer([new Backend("a")]);
        balancer.MarkDown("a");
        Assert.Throws<NoBackendAvailableException>(() => balancer.Next());

        balancer.MarkUp("a");

        Assert.Equal(new[] { "a", "a" }, Picks.Take(balancer, 2));
    }

    [Fact(DisplayName = "handles weights whose sum does not fit in an int")]
    public void HandlesHugeWeights()
    {
        var balancer = new LoadBalancer([new Backend("a", 1_500_000_000), new Backend("b", 1_500_000_000)]);

        Assert.Equal(new[] { "a", "b", "a", "b" }, Picks.Take(balancer, 4));
    }

    [Fact(DisplayName = "returns the very Backend objects it was given")]
    public void ReturnsTheGivenBackends()
    {
        var a = new Backend("a", 2);
        var balancer = new LoadBalancer([a, new Backend("b")]);

        Assert.Same(a, balancer.Next());
    }

    [Fact(DisplayName = "restarts the weighted rotation when a backend comes back")]
    public void RestartsTheWeightedRotation()
    {
        var balancer = new LoadBalancer([new Backend("a", 5), new Backend("b", 1), new Backend("c", 1)]);
        balancer.MarkDown("b");
        Picks.Take(balancer, 3);

        balancer.MarkUp("b");

        Assert.Equal(new[] { "a", "a", "b", "a", "c", "a", "a" }, Picks.Take(balancer, 7));
    }
}
