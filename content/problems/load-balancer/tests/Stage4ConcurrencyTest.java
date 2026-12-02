import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 4: many callers at once")
class Stage4ConcurrencyTest {
    private static final int THREADS = 8;

    @Test
    @DisplayName("shares calls exactly when many threads call next")
    void sharesCallsExactly() throws Exception {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a"), new Backend("b"), new Backend("c"), new Backend("d")));

        Map<String, Integer> counts = callFromManyThreads(balancer, 5_000);

        assertEquals(new TreeMap<>(Map.of("a", 10_000, "b", 10_000, "c", 10_000, "d", 10_000)), counts);
    }

    @Test
    @DisplayName("keeps weighted shares exact under load")
    void keepsWeightedSharesExact() throws Exception {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 2), new Backend("b", 1)));

        Map<String, Integer> counts = callFromManyThreads(balancer, 6_000);

        assertEquals(new TreeMap<>(Map.of("a", 32_000, "b", 16_000)), counts);
    }

    @Test
    @DisplayName("keeps working while another thread changes health")
    void keepsWorkingDuringHealthChanges() throws Exception {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a"), new Backend("b"), new Backend("c")));
        Thread flapper = new Thread(() -> {
            for (int i = 0; i < 20_000; i++) {
                if (i % 2 == 0) balancer.markDown("b");
                else balancer.markUp("b");
            }
        });
        flapper.start();

        Map<String, Integer> counts = callFromManyThreads(balancer, 5_000);
        flapper.join();

        assertEquals(40_000, counts.values().stream().mapToInt(Integer::intValue).sum());
    }

    private static Map<String, Integer> callFromManyThreads(LoadBalancer balancer, int callsEach) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        try {
            List<Callable<Map<String, Integer>>> callers = new ArrayList<>();
            for (int t = 0; t < THREADS; t++) callers.add(() -> Picks.count(balancer, callsEach));
            Map<String, Integer> total = new TreeMap<>();
            for (Future<Map<String, Integer>> result : pool.invokeAll(callers)) {
                result.get().forEach((id, n) -> total.merge(id, n, Integer::sum));
            }
            return total;
        } finally {
            pool.shutdownNow();
        }
    }
}
