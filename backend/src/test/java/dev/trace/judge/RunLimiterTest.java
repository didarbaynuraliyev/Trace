package dev.trace.judge;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import dev.trace.common.TooManyRunsException;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class RunLimiterTest {
    private static final int PER_MINUTE = 3;

    private MovingClock clock;
    private RunLimiter limiter;

    @BeforeEach
    void setUp() {
        clock = new MovingClock();
        TraceProperties properties = new TraceProperties(".", new TraceProperties.Runner(
                RunnerMode.DOCKER, "trace-runner", Duration.ofSeconds(30), Duration.ofSeconds(45), 2, PER_MINUTE));
        limiter = new RunLimiter(properties, clock);
    }

    private void runOnce(String caller) {
        limiter.start(caller);
        limiter.finish(caller);
    }

    @Nested
    class Start {
        @Test
        void refusesASecondRunWhileTheFirstIsGoing() {
            limiter.start("account:a");
            TooManyRunsException e = assertThrows(TooManyRunsException.class, () -> limiter.start("account:a"));
            assertEquals(RunLimiter.STILL_RUNNING, e.getMessage());
        }

        @Test
        void letsOtherCallersRunAtTheSameTime() {
            limiter.start("account:a");
            assertDoesNotThrow(() -> limiter.start("address:127.0.0.1"));
        }

        @Test
        void refusesRunsOverTheLimitAndSaysWhenToTryAgain() {
            for (int i = 0; i < PER_MINUTE; i++) {
                runOnce("account:a");
                clock.advance(Duration.ofSeconds(10));
            }
            TooManyRunsException e = assertThrows(TooManyRunsException.class, () -> limiter.start("account:a"));
            assertEquals("You have run code 3 times in the last minute. Try again in 30 seconds.", e.getMessage());
        }

        @Test
        void allowsRunsAgainOnceTheOldestLeavesTheWindow() {
            for (int i = 0; i < PER_MINUTE; i++) runOnce("account:a");
            clock.advance(RunLimiter.WINDOW.plusMillis(1));
            assertDoesNotThrow(() -> limiter.start("account:a"));
        }

        @Test
        void forgetsCallersThatStoppedRunning() {
            for (int i = 0; i <= 1_000; i++) runOnce("address:10.0.0." + i);
            clock.advance(RunLimiter.WINDOW.plusSeconds(1));
            runOnce("address:10.0.1.1");
            assertEquals(1, limiter.tracked());
        }
    }

    @Nested
    class Finish {
        @Test
        void letsTheSameCallerStartAgain() {
            limiter.start("account:a");
            limiter.finish("account:a");
            assertDoesNotThrow(() -> limiter.start("account:a"));
        }

        @Test
        void ignoresCallersThatNeverStarted() {
            assertDoesNotThrow(() -> limiter.finish("account:nobody"));
        }
    }

    private static final class MovingClock extends Clock {
        private Instant now = Instant.parse("2026-12-03T12:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
