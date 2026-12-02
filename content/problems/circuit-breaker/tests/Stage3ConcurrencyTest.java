import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 3: many callers at once")
class Stage3ConcurrencyTest {
    private static final Duration COOL_DOWN = Duration.ofSeconds(30);
    private static final int THREADS = 8;

    private final ManualClock clock = new ManualClock();
    private final ExecutorService pool = Executors.newFixedThreadPool(THREADS);

    @AfterEach
    void stopThreads() {
        pool.shutdownNow();
    }

    @Test
    @DisplayName("lets only one trial call through while half-open")
    void letsOnlyOneTrialThrough() throws Exception {
        CircuitBreaker breaker = new CircuitBreaker(3, COOL_DOWN, clock);
        Calls.fail(breaker, 3);
        clock.advance(COOL_DOWN);
        CountDownLatch started = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);

        Future<String> trial = pool.submit(() -> breaker.call(() -> {
            started.countDown();
            Calls.await(release);
            return "trial";
        }));
        Calls.await(started);

        assertThrows(CircuitOpenException.class, () -> breaker.call(() -> "second"));
        release.countDown();
        assertEquals("trial", trial.get(5, TimeUnit.SECONDS));
        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());
    }

    @Test
    @DisplayName("counts failures from many threads without losing any")
    void countsEveryFailure() throws Exception {
        CircuitBreaker breaker = new CircuitBreaker(40_000, COOL_DOWN, clock);

        runEverywhere(39_999, () -> Calls.fail(breaker, 1));
        assertEquals(CircuitBreaker.State.CLOSED, breaker.state());

        Calls.fail(breaker, 1);
        assertEquals(CircuitBreaker.State.OPEN, breaker.state());
    }

    @Test
    @DisplayName("rejects every call while open, whichever thread makes it")
    void rejectsEveryCallWhileOpen() throws Exception {
        CircuitBreaker breaker = new CircuitBreaker(3, COOL_DOWN, clock);
        Calls.fail(breaker, 3);
        AtomicInteger runs = new AtomicInteger();
        AtomicInteger rejected = new AtomicInteger();

        runEverywhere(8_000, () -> {
            try {
                breaker.call(runs::incrementAndGet);
            } catch (CircuitOpenException e) {
                rejected.incrementAndGet();
            }
        });

        assertEquals(0, runs.get());
        assertEquals(8_000, rejected.get());
    }

    private void runEverywhere(int calls, Runnable call) throws Exception {
        List<Callable<Void>> tasks = new ArrayList<>();
        for (int t = 0; t < THREADS; t++) {
            int share = calls / THREADS + (t < calls % THREADS ? 1 : 0);
            tasks.add(() -> {
                for (int i = 0; i < share; i++) call.run();
                return null;
            });
        }
        for (Future<Void> done : pool.invokeAll(tasks)) done.get();
    }
}
