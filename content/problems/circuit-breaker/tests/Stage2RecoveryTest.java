import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 2: recovery")
class Stage2RecoveryTest {
    private static final Duration COOL_DOWN = Duration.ofSeconds(30);
    private static final Duration ONE_MILLI = Duration.ofMillis(1);

    private final ManualClock clock = new ManualClock();
    private final CircuitBreaker breaker = new CircuitBreaker(3, COOL_DOWN, clock);

    @Test
    @DisplayName("stays open until the cool-down has passed")
    void staysOpenDuringTheCoolDown() {
        Calls.fail(breaker, 3);

        clock.advance(COOL_DOWN.minus(ONE_MILLI));

        assertEquals(CircuitBreaker.State.OPEN, breaker.state());
        assertThrows(CircuitOpenException.class, () -> breaker.call(() -> "too early"));
    }

    @Test
    @DisplayName("turns half-open once the cool-down has passed")
    void turnsHalfOpen() {
        Calls.fail(breaker, 3);

        clock.advance(COOL_DOWN);

        assertEquals(CircuitBreaker.State.HALF_OPEN, breaker.state());
    }

    @Test
    @DisplayName("closes after a successful trial call")
    void closesAfterASuccessfulTrial() {
        Calls.fail(breaker, 3);
        clock.advance(COOL_DOWN);

        assertEquals("ok", breaker.call(() -> "ok"));

        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());
    }

    @Test
    @DisplayName("opens again for a full cool-down after a failed trial")
    void opensAgainAfterAFailedTrial() {
        Calls.fail(breaker, 3);
        clock.advance(COOL_DOWN.plusSeconds(5));

        Calls.fail(breaker, 1);
        assertEquals(CircuitBreaker.State.OPEN, breaker.state());

        clock.advance(COOL_DOWN.minus(ONE_MILLI));
        assertEquals(CircuitBreaker.State.OPEN, breaker.state());
        clock.advance(ONE_MILLI);
        assertEquals(CircuitBreaker.State.HALF_OPEN, breaker.state());
    }

    @Test
    @DisplayName("counts the cool-down from the failure that opened it")
    void countsFromTheFailureThatOpenedIt() {
        Calls.fail(breaker, 2);
        clock.advance(Duration.ofSeconds(10));
        Calls.fail(breaker, 1);

        clock.advance(Duration.ofSeconds(25));
        assertEquals(CircuitBreaker.State.OPEN, breaker.state());
        clock.advance(Duration.ofSeconds(5));
        assertEquals(CircuitBreaker.State.HALF_OPEN, breaker.state());
    }

    @Test
    @DisplayName("needs the full threshold again after closing")
    void needsTheFullThresholdAgain() {
        Calls.fail(breaker, 3);
        clock.advance(COOL_DOWN);
        breaker.call(() -> "ok");

        Calls.fail(breaker, 2);
        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());
        Calls.fail(breaker, 1);
        assertEquals(CircuitBreaker.State.OPEN, breaker.state());
    }
}
