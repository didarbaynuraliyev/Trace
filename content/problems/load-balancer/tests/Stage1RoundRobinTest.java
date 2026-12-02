import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 1: round robin")
class Stage1RoundRobinTest {
    private static final Backend A = new Backend("a");
    private static final Backend B = new Backend("b");
    private static final Backend C = new Backend("c");

    @Test
    @DisplayName("hands out backends in list order and wraps around")
    void handsOutInListOrder() {
        LoadBalancer balancer = new LoadBalancer(List.of(A, B, C));

        assertEquals(List.of("a", "b", "c", "a", "b", "c", "a"), Picks.take(balancer, 7));
    }

    @Test
    @DisplayName("keeps handing out a single backend")
    void handsOutASingleBackend() {
        LoadBalancer balancer = new LoadBalancer(List.of(A));

        assertEquals(List.of("a", "a", "a"), Picks.take(balancer, 3));
    }

    @Test
    @DisplayName("rejects an empty list")
    void rejectsAnEmptyList() {
        assertThrows(IllegalArgumentException.class, () -> new LoadBalancer(List.of()));
    }

    @Test
    @DisplayName("rejects two backends with the same id")
    void rejectsDuplicateIds() {
        assertThrows(IllegalArgumentException.class, () -> new LoadBalancer(List.of(A, new Backend("a"))));
    }

    @Test
    @DisplayName("ignores later changes to the list it was given")
    void copiesTheList() {
        List<Backend> backends = new ArrayList<>(List.of(A, B));
        LoadBalancer balancer = new LoadBalancer(backends);
        backends.add(C);

        assertEquals(List.of("a", "b", "a", "b"), Picks.take(balancer, 4));
    }
}
