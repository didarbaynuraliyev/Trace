using System.ComponentModel;
using Xunit;

[DisplayName("Stage 4: many callers at once")]
public class Stage4ConcurrencyTests
{
    private const int Threads = 8;

    [Fact(DisplayName = "shares calls exactly when many threads call Next")]
    public void SharesCallsExactly()
    {
        var balancer = new LoadBalancer([new Backend("a"), new Backend("b"), new Backend("c"), new Backend("d")]);

        var counts = CallFromManyThreads(balancer, 5_000);

        Assert.Equal(Picks.Shares(("a", 10_000), ("b", 10_000), ("c", 10_000), ("d", 10_000)), counts);
    }

    [Fact(DisplayName = "keeps weighted shares exact under load")]
    public void KeepsWeightedSharesExact()
    {
        var balancer = new LoadBalancer([new Backend("a", 2), new Backend("b", 1)]);

        var counts = CallFromManyThreads(balancer, 6_000);

        Assert.Equal(Picks.Shares(("a", 32_000), ("b", 16_000)), counts);
    }

    [Fact(DisplayName = "keeps working while another thread changes health")]
    public void KeepsWorkingDuringHealthChanges()
    {
        var balancer = new LoadBalancer([new Backend("a"), new Backend("b"), new Backend("c")]);
        var flapper = Task.Factory.StartNew(() =>
        {
            for (int i = 0; i < 20_000; i++)
            {
                if (i % 2 == 0) balancer.MarkDown("b");
                else balancer.MarkUp("b");
            }
        }, TaskCreationOptions.LongRunning);

        var counts = CallFromManyThreads(balancer, 5_000);
        flapper.Wait();

        Assert.Equal(40_000, counts.Values.Sum());
    }

    private static SortedDictionary<string, int> CallFromManyThreads(LoadBalancer balancer, int callsEach)
    {
        using var start = new Barrier(Threads);
        var callers = Enumerable.Range(0, Threads).Select(_ => Task.Factory.StartNew(() =>
        {
            start.SignalAndWait();
            return Picks.Count(balancer, callsEach);
        }, TaskCreationOptions.LongRunning)).ToArray();
        Task.WaitAll(callers);
        var total = new SortedDictionary<string, int>(StringComparer.Ordinal);
        foreach (var result in callers)
        {
            foreach ((string id, int calls) in result.Result) total[id] = total.GetValueOrDefault(id) + calls;
        }
        return total;
    }
}
