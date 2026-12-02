import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 4: a total you can trust")
class Stage4TotalTest {
    private final Bank bank = new Bank();

    @Test
    @DisplayName("never counts money that is halfway through a transfer")
    void neverSeesMoneyInFlight() throws Exception {
        List<String> ids = Workers.open(bank, 20, 1_000);
        AtomicBoolean done = new AtomicBoolean();
        List<Long> wrong = new ArrayList<>();
        List<Runnable> jobs = new ArrayList<>();
        for (int t = 0; t < 6; t++) {
            Random random = new Random(t);
            jobs.add(() -> {
                while (!done.get()) {
                    String from = ids.get(random.nextInt(ids.size()));
                    String to = ids.get(random.nextInt(ids.size()));
                    if (!from.equals(to)) Workers.tryTransfer(bank, from, to, 1 + random.nextInt(100));
                }
            });
        }
        jobs.add(() -> {
            try {
                for (int i = 0; i < 3_000; i++) {
                    long total = bank.total();
                    if (total != 20_000) wrong.add(total);
                }
            } finally {
                done.set(true);
            }
        });

        Workers.runTogether(jobs);

        assertEquals(List.of(), wrong.subList(0, Math.min(5, wrong.size())));
    }
}
