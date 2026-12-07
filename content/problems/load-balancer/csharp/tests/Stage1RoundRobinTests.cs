using System.ComponentModel;
using Xunit;

[DisplayName("Stage 1: round robin")]
public class Stage1RoundRobinTests
{
    private static readonly Backend A = new("a");
    private static readonly Backend B = new("b");
    private static readonly Backend C = new("c");

    [Fact(DisplayName = "hands out backends in list order and wraps around")]
    public void HandsOutInListOrder()
    {
        var balancer = new LoadBalancer([A, B, C]);

        Assert.Equal(new[] { "a", "b", "c", "a", "b", "c", "a" }, Picks.Take(balancer, 7));
    }

    [Fact(DisplayName = "keeps handing out a single backend")]
    public void HandsOutASingleBackend()
    {
        var balancer = new LoadBalancer([A]);

        Assert.Equal(new[] { "a", "a", "a" }, Picks.Take(balancer, 3));
    }

    [Fact(DisplayName = "rejects an empty list")]
    public void RejectsAnEmptyList()
    {
        Assert.Throws<ArgumentException>(() => new LoadBalancer([]));
    }

    [Fact(DisplayName = "rejects two backends with the same id")]
    public void RejectsDuplicateIds()
    {
        Assert.Throws<ArgumentException>(() => new LoadBalancer([A, new Backend("a")]));
    }

    [Fact(DisplayName = "ignores later changes to the list it was given")]
    public void CopiesTheList()
    {
        var backends = new List<Backend> { A, B };
        var balancer = new LoadBalancer(backends);
        backends.Add(C);

        Assert.Equal(new[] { "a", "b", "a", "b" }, Picks.Take(balancer, 4));
    }
}
