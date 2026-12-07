public sealed class LoadBalancer
{
    private readonly Backend[] backends;
    private readonly Dictionary<string, int> positions = new();
    private readonly long[] current;
    private readonly bool[] down;
    private readonly Lock gate = new();

    public LoadBalancer(IEnumerable<Backend> backends)
    {
        ArgumentNullException.ThrowIfNull(backends);
        this.backends = backends.ToArray();
        if (this.backends.Length == 0) throw new ArgumentException("A load balancer needs at least one backend");
        for (int i = 0; i < this.backends.Length; i++)
        {
            string id = this.backends[i].Id;
            if (!positions.TryAdd(id, i)) throw new ArgumentException($"Two backends share the id {id}");
        }
        current = new long[this.backends.Length];
        down = new bool[this.backends.Length];
    }

    public Backend Next()
    {
        lock (gate)
        {
            long total = 0;
            int best = -1;
            for (int i = 0; i < backends.Length; i++)
            {
                if (down[i]) continue;
                int weight = backends[i].Weight;
                current[i] += weight;
                total += weight;
                if (best < 0 || current[i] > current[best]) best = i;
            }
            if (best < 0) throw new NoBackendAvailableException("Every backend is marked down");
            current[best] -= total;
            return backends[best];
        }
    }

    public void MarkDown(string id) => SetDown(id, true);

    public void MarkUp(string id) => SetDown(id, false);

    private void SetDown(string id, bool value)
    {
        lock (gate)
        {
            if (!positions.TryGetValue(id, out int position)) throw new ArgumentException($"No backend with id {id}");
            if (down[position] == value) return;
            down[position] = value;
            Array.Clear(current);
        }
    }
}
