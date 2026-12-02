import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Submit checks")
class LoadBalancerSubmitTest {

    @Test
    @DisplayName("never hands out a heavy backend that is down")
    void neverHandsOutAHeavyBackendThatIsDown() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 10), new Backend("b", 1)));
        Picks.take(balancer, 5);

        balancer.markDown("a");

        assertEquals(List.of("b", "b", "b"), Picks.take(balancer, 3));
    }

    @Test
    @DisplayName("comes back after the only backend was down")
    void comesBackAfterTheOnlyBackendWasDown() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a")));
        balancer.markDown("a");
        assertThrows(NoBackendAvailableException.class, balancer::next);

        balancer.markUp("a");

        assertEquals(List.of("a", "a"), Picks.take(balancer, 2));
    }

    @Test
    @DisplayName("handles weights whose sum does not fit in an int")
    void handlesHugeWeights() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 1_500_000_000), new Backend("b", 1_500_000_000)));

        assertEquals(List.of("a", "b", "a", "b"), Picks.take(balancer, 4));
    }

    @Test
    @DisplayName("returns the very Backend objects it was given")
    void returnsTheGivenBackends() {
        Backend a = new Backend("a", 2);
        LoadBalancer balancer = new LoadBalancer(List.of(a, new Backend("b")));

        assertSame(a, balancer.next());
    }

    @Test
    @DisplayName("restarts the weighted rotation when a backend comes back")
    void restartsTheWeightedRotation() {
        LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a", 5), new Backend("b", 1), new Backend("c", 1)));
        balancer.markDown("b");
        Picks.take(balancer, 3);

        balancer.markUp("b");

        assertEquals(List.of("a", "a", "b", "a", "c", "a", "a"), Picks.take(balancer, 7));
    }
}
