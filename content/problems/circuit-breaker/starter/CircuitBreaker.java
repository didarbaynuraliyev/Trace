import java.time.Clock;
import java.time.Duration;
import java.util.function.Supplier;

public final class CircuitBreaker {

    public enum State { CLOSED, OPEN, HALF_OPEN }

    public CircuitBreaker(int failureThreshold, Duration openFor, Clock clock) {
        throw new UnsupportedOperationException("Stage 1: check and keep the settings");
    }

    public <T> T call(Supplier<T> action) {
        throw new UnsupportedOperationException("Stage 1: run the action and count failures");
    }

    public State state() {
        throw new UnsupportedOperationException("Stage 1: report the state");
    }
}
