import java.util.List;

public final class LoadBalancer {

    public LoadBalancer(List<Backend> backends) {
        throw new UnsupportedOperationException("Stage 1: keep the backends and start the rotation");
    }

    public Backend next() {
        throw new UnsupportedOperationException("Stage 1: hand out the next backend");
    }

    public void markDown(String id) {
        throw new UnsupportedOperationException("Stage 2: take a backend out of the rotation");
    }

    public void markUp(String id) {
        throw new UnsupportedOperationException("Stage 2: put a backend back into the rotation");
    }
}
