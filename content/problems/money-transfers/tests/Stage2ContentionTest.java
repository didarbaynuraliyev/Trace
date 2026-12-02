import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 2: many transfers at once")
class Stage2ContentionTest {
    private final Bank bank = new Bank();

    @Test
    @DisplayName("keeps every cent when many threads move money")
    void keepsEveryCent() throws Exception {
        List<String> ids = Workers.open(bank, 10, 1_000);
        List<Runnable> jobs = new ArrayList<>();
        for (int t = 0; t < 8; t++) {
            Random random = new Random(t);
            jobs.add(() -> {
                for (int i = 0; i < 20_000; i++) {
                    String from = ids.get(random.nextInt(ids.size()));
                    String to = ids.get(random.nextInt(ids.size()));
                    if (!from.equals(to)) Workers.tryTransfer(bank, from, to, 1 + random.nextInt(50));
                }
            });
        }

        Workers.runTogether(jobs);

        long sum = 0;
        for (String id : ids) {
            assertTrue(bank.balance(id) >= 0, id + " went below zero");
            sum += bank.balance(id);
        }
        assertEquals(10_000, sum);
    }

    @Test
    @DisplayName("never lets a balance go below zero when threads race for it")
    void neverOverdraws() throws Exception {
        bank.open("source", 10_000);
        bank.open("sink", 0);
        AtomicInteger succeeded = new AtomicInteger();
        List<Runnable> jobs = new ArrayList<>();
        for (int t = 0; t < 16; t++) {
            jobs.add(() -> {
                for (int i = 0; i < 1_000; i++) {
                    if (Workers.tryTransfer(bank, "source", "sink", 1)) succeeded.incrementAndGet();
                }
            });
        }

        Workers.runTogether(jobs);

        assertEquals(10_000, succeeded.get());
        assertEquals(0, bank.balance("source"));
        assertEquals(10_000, bank.balance("sink"));
    }
}
