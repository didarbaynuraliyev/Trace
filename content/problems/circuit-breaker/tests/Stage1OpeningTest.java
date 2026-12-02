import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 1: opening")
class Stage1OpeningTest {
    private final ManualClock clock = new ManualClock();
    private final CircuitBreaker breaker = new CircuitBreaker(3, Duration.ofSeconds(30), clock);

    @Test
    @DisplayName("passes results through while closed")
    void passesResultsThrough() {
        assertEquals("ok", breaker.call(() -> "ok"));
        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());
    }

    @Test
    @DisplayName("rethrows the action's exception unchanged")
    void rethrowsTheException() {
        IllegalStateException thrown = assertThrows(IllegalStateException.class, () -> breaker.call(() -> {
            throw Calls.DOWN;
        }));

        assertSame(Calls.DOWN, thrown);
    }

    @Test
    @DisplayName("opens after the threshold of failures in a row")
    void opensAfterTheThreshold() {
        Calls.fail(breaker, 2);
        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());

        Calls.fail(breaker, 1);

        assertEquals(CircuitBreaker.State.OPEN, breaker.state());
    }

    @Test
    @DisplayName("rejects calls without running them while open")
    void rejectsCallsWhileOpen() {
        Calls.fail(breaker, 3);
        AtomicInteger runs = new AtomicInteger();

        assertThrows(CircuitOpenException.class, () -> breaker.call(runs::incrementAndGet));
        assertEquals(0, runs.get());
    }

    @Test
    @DisplayName("starts counting again after a success")
    void startsCountingAgainAfterASuccess() {
        Calls.fail(breaker, 2);
        breaker.call(() -> "ok");
        Calls.fail(breaker, 2);

        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());
    }

    @Test
    @DisplayName("rejects settings that make no sense")
    void rejectsBadSettings() {
        assertThrows(IllegalArgumentException.class, () -> new CircuitBreaker(0, Duration.ofSeconds(1), clock));
        assertThrows(IllegalArgumentException.class, () -> new CircuitBreaker(1, Duration.ZERO, clock));
        assertThrows(IllegalArgumentException.class, () -> new CircuitBreaker(1, Duration.ofSeconds(-1), clock));
    }
}
