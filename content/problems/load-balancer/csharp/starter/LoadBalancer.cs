public sealed class LoadBalancer
{
    public LoadBalancer(IEnumerable<Backend> backends)
    {
        throw new NotImplementedException("Stage 1: keep the backends and start the rotation");
    }

    public Backend Next()
    {
        throw new NotImplementedException("Stage 1: hand out the next backend");
    }

    public void MarkDown(string id)
    {
        throw new NotImplementedException("Stage 2: take a backend out of the rotation");
    }

    public void MarkUp(string id)
    {
        throw new NotImplementedException("Stage 2: put a backend back into the rotation");
    }
}
