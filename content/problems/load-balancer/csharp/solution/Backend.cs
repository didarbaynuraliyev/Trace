public sealed record Backend
{
    public Backend(string id, int weight = 1)
    {
        if (string.IsNullOrWhiteSpace(id)) throw new ArgumentException("A backend needs an id");
        if (weight < 1) throw new ArgumentException($"Weight must be at least 1, got {weight}");
        Id = id;
        Weight = weight;
    }

    public string Id { get; }

    public int Weight { get; }
}
