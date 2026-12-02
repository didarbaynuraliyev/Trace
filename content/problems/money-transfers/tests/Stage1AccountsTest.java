import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Stage 1: accounts and transfers")
class Stage1AccountsTest {
    private final Bank bank = new Bank();

    @Test
    @DisplayName("opens accounts with a starting balance")
    void opensAccounts() {
        bank.open("a", 100);

        assertEquals(100, bank.balance("a"));
    }

    @Test
    @DisplayName("moves money from one account to another")
    void movesMoney() {
        bank.open("a", 100);
        bank.open("b", 50);

        bank.transfer("a", "b", 30);

        assertEquals(70, bank.balance("a"));
        assertEquals(80, bank.balance("b"));
    }

    @Test
    @DisplayName("allows moving the whole balance")
    void movesTheWholeBalance() {
        bank.open("a", 100);
        bank.open("b", 0);

        bank.transfer("a", "b", 100);

        assertEquals(0, bank.balance("a"));
        assertEquals(100, bank.balance("b"));
    }

    @Test
    @DisplayName("refuses to overdraw and changes nothing")
    void refusesToOverdraw() {
        bank.open("a", 100);
        bank.open("b", 0);

        assertThrows(InsufficientFundsException.class, () -> bank.transfer("a", "b", 150));

        assertEquals(100, bank.balance("a"));
        assertEquals(0, bank.balance("b"));
    }

    @Test
    @DisplayName("rejects amounts that are not positive, and transfers to the same account")
    void rejectsBadTransfers() {
        bank.open("a", 100);
        bank.open("b", 0);

        assertThrows(IllegalArgumentException.class, () -> bank.transfer("a", "b", 0));
        assertThrows(IllegalArgumentException.class, () -> bank.transfer("a", "b", -5));
        assertThrows(IllegalArgumentException.class, () -> bank.transfer("a", "a", 10));
    }

    @Test
    @DisplayName("rejects unknown accounts without moving any money")
    void rejectsUnknownAccounts() {
        bank.open("a", 100);

        assertThrows(UnknownAccountException.class, () -> bank.transfer("a", "nobody", 10));
        assertThrows(UnknownAccountException.class, () -> bank.transfer("nobody", "a", 10));
        assertThrows(UnknownAccountException.class, () -> bank.balance("nobody"));
        assertEquals(100, bank.balance("a"));
    }

    @Test
    @DisplayName("rejects a duplicate id and a negative opening balance")
    void rejectsBadAccounts() {
        bank.open("a", 100);

        assertThrows(IllegalArgumentException.class, () -> bank.open("a", 5));
        assertThrows(IllegalArgumentException.class, () -> bank.open("b", -1));
        assertEquals(100, bank.balance("a"));
    }

    @Test
    @DisplayName("adds every balance into the total")
    void addsUpTheTotal() {
        bank.open("a", 100);
        bank.open("b", 50);
        bank.open("c", 0);

        assertEquals(150, bank.total());
    }
}
