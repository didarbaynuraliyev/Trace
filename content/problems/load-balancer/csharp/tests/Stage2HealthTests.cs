using System.ComponentModel;
using Xunit;

[DisplayName("Stage 2: health checks")]
public class Stage2HealthTests
{
    private readonly LoadBalancer balancer = new([new Backend("a"), new Backend("b"), new Backend("c")]);

    [Fact(DisplayName = "skips a backend that is down")]
    public void SkipsABackendThatIsDown()
    {
        balancer.MarkDown("b");

        Assert.Equal(new[] { "a", "c", "a", "c" }, Picks.Take(balancer, 4));
    }

    [Fact(DisplayName = "starts the rotation over when health changes")]
    public void StartsOverWhenHealthChanges()
    {
        Assert.Equal(new[] { "a", "b" }, Picks.Take(balancer, 2));

        balancer.MarkDown("c");

        Assert.Equal(new[] { "a", "b", "a" }, Picks.Take(balancer, 3));
    }

    [Fact(DisplayName = "puts a backend back with MarkUp")]
    public void PutsABackendBack()
    {
        balancer.MarkDown("b");
        Assert.Equal(new[] { "a", "c" }, Picks.Take(balancer, 2));

        balancer.MarkUp("b");

        Assert.Equal(new[] { "a", "b", "c" }, Picks.Take(balancer, 3));
    }

    [Fact(DisplayName = "treats a repeated mark as no change")]
    public void IgnoresARepeatedMark()
    {
        balancer.MarkDown("b");
        Assert.Equal(new[] { "a" }, Picks.Take(balancer, 1));

        balancer.MarkDown("b");
        balancer.MarkUp("a");

        Assert.Equal(new[] { "c", "a" }, Picks.Take(balancer, 2));
    }

    [Fact(DisplayName = "fails when every backend is down")]
    public void FailsWhenEveryBackendIsDown()
    {
        balancer.MarkDown("a");
        balancer.MarkDown("b");
        balancer.MarkDown("c");

        Assert.Throws<NoBackendAvailableException>(() => balancer.Next());
    }

    [Fact(DisplayName = "rejects an id it does not know")]
    public void RejectsAnUnknownId()
    {
        Assert.Throws<ArgumentException>(() => balancer.MarkDown("z"));
        Assert.Throws<ArgumentException>(() => balancer.MarkUp("z"));
    }
}
