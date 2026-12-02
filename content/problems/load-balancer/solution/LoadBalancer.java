import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public final class LoadBalancer {
    private final List<Backend> backends;
    private final Map<String, Integer> positions = new HashMap<>();
    private final long[] current;
    private final boolean[] down;

    public LoadBalancer(List<Backend> backends) {
        if (backends == null || backends.isEmpty()) {
            throw new IllegalArgumentException("A load balancer needs at least one backend");
        }
        this.backends = List.copyOf(backends);
        for (int i = 0; i < this.backends.size(); i++) {
            String id = this.backends.get(i).id();
            if (positions.put(id, i) != null) throw new IllegalArgumentException("Two backends share the id " + id);
        }
        this.current = new long[this.backends.size()];
        this.down = new boolean[this.backends.size()];
    }

    public synchronized Backend next() {
        long total = 0;
        int best = -1;
        for (int i = 0; i < backends.size(); i++) {
            if (down[i]) continue;
            int weight = backends.get(i).weight();
            current[i] += weight;
            total += weight;
            if (best < 0 || current[i] > current[best]) best = i;
        }
        if (best < 0) throw new NoBackendAvailableException("Every backend is marked down");
        current[best] -= total;
        return backends.get(best);
    }

    public synchronized void markDown(String id) {
        setDown(id, true);
    }

    public synchronized void markUp(String id) {
        setDown(id, false);
    }

    private void setDown(String id, boolean value) {
        Integer position = positions.get(id);
        if (position == null) throw new IllegalArgumentException("No backend with id " + id);
        if (down[position] == value) return;
        down[position] = value;
        Arrays.fill(current, 0);
    }
}
