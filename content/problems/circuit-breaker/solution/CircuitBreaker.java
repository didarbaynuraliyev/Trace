import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.function.Supplier;

public final class CircuitBreaker {

    public enum State { CLOSED, OPEN, HALF_OPEN }

    private final int failureThreshold;
    private final Duration openFor;
    private final Clock clock;
    private int failures;
    private Instant openUntil;
    private boolean trialRunning;

    public CircuitBreaker(int failureThreshold, Duration openFor, Clock clock) {
        if (failureThreshold < 1) {
            throw new IllegalArgumentException("The failure threshold must be at least 1, got " + failureThreshold);
        }
        if (openFor == null || openFor.isZero() || openFor.isNegative()) {
            throw new IllegalArgumentException("The open period must be positive, got " + openFor);
        }
        this.failureThreshold = failureThreshold;
        this.openFor = openFor;
        this.clock = Objects.requireNonNull(clock, "clock");
    }

    public <T> T call(Supplier<T> action) {
        boolean trial = admit();
        T result;
        try {
            result = action.get();
        } catch (RuntimeException | Error e) {
            failed(trial);
            throw e;
        }
        succeeded(trial);
        return result;
    }

    public synchronized State state() {
        if (openUntil == null) return State.CLOSED;
        return clock.instant().isBefore(openUntil) ? State.OPEN : State.HALF_OPEN;
    }

    private synchronized boolean admit() {
        State state = state();
        if (state == State.CLOSED) return false;
        if (state == State.OPEN) throw new CircuitOpenException("The circuit is open until " + openUntil);
        if (trialRunning) throw new CircuitOpenException("A trial call is already running");
        trialRunning = true;
        return true;
    }

    private synchronized void failed(boolean trial) {
        if (trial) {
            trialRunning = false;
            open();
        } else if (openUntil == null && ++failures >= failureThreshold) {
            open();
        }
    }

    private synchronized void succeeded(boolean trial) {
        if (trial) {
            trialRunning = false;
            openUntil = null;
        }
        if (openUntil == null) failures = 0;
    }

    private void open() {
        openUntil = clock.instant().plus(openFor);
        failures = 0;
    }
}
