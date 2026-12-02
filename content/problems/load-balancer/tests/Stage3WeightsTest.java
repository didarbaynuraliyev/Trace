import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 3: weights")
class Stage3WeightsTest {

    @Test
    @DisplayName("spreads a heavy backend out instead of sending it a burst")
    void spreadsAHeavyBackendOut() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 5), new Backend("b", 1), new Backend("c", 1)));

        assertEquals(List.of("a", "a", "b", "a", "c", "a", "a", "a", "a", "b", "a", "c", "a", "a"), Picks.take(balancer, 14));
    }

    @Test
    @DisplayName("gives each backend its share of the calls")
    void givesEachBackendItsShare() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 3), new Backend("b", 2), new Backend("c", 1)));

        assertEquals(new TreeMap<>(Map.of("a", 300, "b", 200, "c", 100)), Picks.count(balancer, 600));
    }

    @Test
    @DisplayName("shares the calls among the backends that are up")
    void sharesAmongBackendsThatAreUp() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 3), new Backend("b", 2), new Backend("c", 1)));

        balancer.markDown("a");

        assertEquals(new TreeMap<>(Map.of("b", 200, "c", 100)), Picks.count(balancer, 300));
    }

    @Test
    @DisplayName("treats equal weights as plain round robin")
    void treatsEqualWeightsAsRoundRobin() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 2), new Backend("b", 2), new Backend("c", 2)));

        assertEquals(List.of("a", "b", "c", "a", "b", "c"), Picks.take(balancer, 6));
    }
}
