import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Money")
class MoneyTest {

    @Test
    @DisplayName("takes a percentage and rounds to the nearest cent")
    void takesAPercentage() {
        assertEquals(150, Money.percentOf(1_000, 15));
        assertEquals(200, Money.percentOf(1_999, 10));
        assertEquals(1_999, Money.percentOf(1_999, 100));
    }

    @Test
    @DisplayName("applies a tax rate in basis points, rounding half a cent up")
    void appliesATaxRate() {
        assertEquals(825, Money.applyRate(10_000, 825));
        assertEquals(165, Money.applyRate(1_999, 825));
        assertEquals(1, Money.applyRate(200, 25));
    }
}
