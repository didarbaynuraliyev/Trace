import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Submit checks")
class CircuitBreakerSubmitTest {
    private static final Duration COOL_DOWN = Duration.ofSeconds(30);

    private final ManualClock clock = new ManualClock();
    private final CircuitBreaker breaker = new CircuitBreaker(2, COOL_DOWN, clock);

    @Test
    @DisplayName("rethrows the original exception from a failed trial")
    void rethrowsFromAFailedTrial() {
        Calls.fail(breaker, 2);
        clock.advance(COOL_DOWN);

        IllegalStateException thrown = assertThrows(IllegalStateException.class, () -> breaker.call(() -> {
            throw Calls.DOWN;
        }));

        assertSame(Calls.DOWN, thrown);
    }

    @Test
    @DisplayName("does not use up the trial when only the state is read")
    void readingTheStateIsNotATrial() {
        Calls.fail(breaker, 2);
        clock.advance(COOL_DOWN);

        assertEquals(CircuitBreaker.State.HALF_OPEN, breaker.state());
        assertEquals(CircuitBreaker.State.HALF_OPEN, breaker.state());
        assertEquals(42, breaker.call(() -> 42));
        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());
    }

    @Test
    @DisplayName("does not stretch the cool-down when calls are rejected")
    void rejectedCallsDoNotStretchTheCoolDown() {
        Calls.fail(breaker, 2);
        clock.advance(Duration.ofSeconds(10));
        assertThrows(CircuitOpenException.class, () -> breaker.call(() -> "early"));

        clock.advance(Duration.ofSeconds(20));

        assertEquals(CircuitBreaker.State.HALF_OPEN, breaker.state());
    }

    @Test
    @DisplayName("counts an Error from the action as a failure and frees the trial")
    void countsAnErrorAsAFailure() {
        Calls.fail(breaker, 2);
        clock.advance(COOL_DOWN);

        assertThrows(AssertionError.class, () -> breaker.call(() -> {
            throw new AssertionError("broken");
        }));
        assertEquals(CircuitBreaker.State.OPEN, breaker.state());

        clock.advance(COOL_DOWN);
        assertEquals("ok", breaker.call(() -> "ok"));
    }

    @Test
    @DisplayName("opens on the first failure when the threshold is one")
    void opensOnTheFirstFailure() {
        CircuitBreaker strict = new CircuitBreaker(1, COOL_DOWN, clock);

        Calls.fail(strict, 1);

        assertEquals(CircuitBreaker.State.OPEN, strict.state());
    }
}
