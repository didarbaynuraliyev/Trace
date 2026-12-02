import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 2: health checks")
class Stage2HealthTest {
    private final LoadBalancer balancer = new LoadBalancer(List.of(new Backend("a"), new Backend("b"), new Backend("c")));

    @Test
    @DisplayName("skips a backend that is down")
    void skipsABackendThatIsDown() {
        balancer.markDown("b");

        assertEquals(List.of("a", "c", "a", "c"), Picks.take(balancer, 4));
    }

    @Test
    @DisplayName("starts the rotation over when health changes")
    void startsOverWhenHealthChanges() {
        assertEquals(List.of("a", "b"), Picks.take(balancer, 2));

        balancer.markDown("c");

        assertEquals(List.of("a", "b", "a"), Picks.take(balancer, 3));
    }

    @Test
    @DisplayName("puts a backend back with markUp")
    void putsABackendBack() {
        balancer.markDown("b");
        assertEquals(List.of("a", "c"), Picks.take(balancer, 2));

        balancer.markUp("b");

        assertEquals(List.of("a", "b", "c"), Picks.take(balancer, 3));
    }

    @Test
    @DisplayName("treats a repeated mark as no change")
    void ignoresARepeatedMark() {
        balancer.markDown("b");
        assertEquals(List.of("a"), Picks.take(balancer, 1));

        balancer.markDown("b");
        balancer.markUp("a");

        assertEquals(List.of("c", "a"), Picks.take(balancer, 2));
    }

    @Test
    @DisplayName("fails when every backend is down")
    void failsWhenEveryBackendIsDown() {
        balancer.markDown("a");
        balancer.markDown("b");
        balancer.markDown("c");

        assertThrows(NoBackendAvailableException.class, balancer::next);
    }

    @Test
    @DisplayName("rejects an id it does not know")
    void rejectsAnUnknownId() {
        assertThrows(IllegalArgumentException.class, () -> balancer.markDown("z"));
        assertThrows(IllegalArgumentException.class, () -> balancer.markUp("z"));
    }
}
