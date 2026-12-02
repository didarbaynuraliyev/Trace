import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

final class Calls {
    static final IllegalStateException DOWN = new IllegalStateException("the service is down");

    private Calls() {
    }

    static void fail(CircuitBreaker breaker, int times) {
        for (int i = 0; i < times; i++) {
            try {
                breaker.call(() -> {
                    throw DOWN;
                });
            } catch (IllegalStateException expected) {
            }
        }
    }

    static void await(CountDownLatch latch) {
        try {
            if (!latch.await(5, TimeUnit.SECONDS)) throw new IllegalStateException("Gave up waiting for the latch");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }
}
