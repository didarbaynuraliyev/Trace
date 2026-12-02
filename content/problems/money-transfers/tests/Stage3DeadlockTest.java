import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 3: no deadlocks")
class Stage3DeadlockTest {
    private final Bank bank = new Bank();

    @Test
    @DisplayName("finishes when two threads send money back and forth")
    void finishesBackAndForth() throws Exception {
        bank.open("a", 1_000_000);
        bank.open("b", 1_000_000);

        Workers.runTogether(List.of(
                () -> repeat("a", "b", 200_000),
                () -> repeat("b", "a", 200_000)));

        assertEquals(2_000_000, bank.balance("a") + bank.balance("b"));
    }

    @Test
    @DisplayName("finishes a ring of transfers")
    void finishesARing() throws Exception {
        bank.open("a", 1_000_000);
        bank.open("b", 1_000_000);
        bank.open("c", 1_000_000);

        Workers.runTogether(List.of(
                () -> repeat("a", "b", 100_000),
                () -> repeat("b", "c", 100_000),
                () -> repeat("c", "a", 100_000)));

        assertEquals(3_000_000, bank.total());
    }

    private void repeat(String from, String to, int times) {
        for (int i = 0; i < times; i++) Workers.tryTransfer(bank, from, to, 1);
    }
}
