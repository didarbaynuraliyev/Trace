public static class Picks
{
    public static List<string> Take(LoadBalancer balancer, int count)
    {
        var ids = new List<string>();
        for (int i = 0; i < count; i++) ids.Add(balancer.Next().Id);
        return ids;
    }

    public static SortedDictionary<string, int> Count(LoadBalancer balancer, int calls)
    {
        var counts = new SortedDictionary<string, int>(StringComparer.Ordinal);
        foreach (string id in Take(balancer, calls)) counts[id] = counts.GetValueOrDefault(id) + 1;
        return counts;
    }

    public static SortedDictionary<string, int> Shares(params (string Id, int Calls)[] shares)
    {
        var expected = new SortedDictionary<string, int>(StringComparer.Ordinal);
        foreach ((string id, int calls) in shares) expected[id] = calls;
        return expected;
    }
}
