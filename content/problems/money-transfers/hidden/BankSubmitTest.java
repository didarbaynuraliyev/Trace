import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Submit checks")
class BankSubmitTest {
    private final Bank bank = new Bank();

    @Test
    @DisplayName("refuses a transfer that would push a balance past Long.MAX_VALUE")
    void refusesAnOverflow() {
        bank.open("rich", Long.MAX_VALUE - 10);
        bank.open("b", 100);

        assertThrows(ArithmeticException.class, () -> bank.transfer("b", "rich", 50));

        assertEquals(Long.MAX_VALUE - 10, bank.balance("rich"));
        assertEquals(100, bank.balance("b"));
    }

    @Test
    @DisplayName("treats a null id as an unknown account")
    void treatsNullAsUnknown() {
        bank.open("a", 100);

        assertThrows(UnknownAccountException.class, () -> bank.transfer(null, "a", 1));
        assertThrows(UnknownAccountException.class, () -> bank.transfer("a", null, 1));
        assertThrows(UnknownAccountException.class, () -> bank.balance(null));
    }

    @Test
    @DisplayName("opens new accounts while transfers are running")
    void opensAccountsDuringTransfers() throws Exception {
        bank.open("x", 1_000);
        bank.open("y", 1_000);
        List<Runnable> jobs = new ArrayList<>();
        jobs.add(() -> {
            for (int i = 0; i < 100_000; i++) Workers.tryTransfer(bank, i % 2 == 0 ? "x" : "y", i % 2 == 0 ? "y" : "x", 3);
        });
        jobs.add(() -> {
            for (int i = 0; i < 1_000; i++) bank.open("new-" + i, 1);
        });

        Workers.runTogether(jobs);

        assertEquals(3_000, bank.total());
    }

    @Test
    @DisplayName("keeps every cent when eight threads fight over two accounts")
    void keepsEveryCentOnTwoAccounts() throws Exception {
        bank.open("a", 500);
        bank.open("b", 500);
        List<Runnable> jobs = new ArrayList<>();
        for (int t = 0; t < 8; t++) {
            boolean forward = t % 2 == 0;
            jobs.add(() -> {
                for (int i = 0; i < 20_000; i++) Workers.tryTransfer(bank, forward ? "a" : "b", forward ? "b" : "a", 7);
            });
        }

        Workers.runTogether(jobs);

        assertEquals(1_000, bank.balance("a") + bank.balance("b"));
    }
}
