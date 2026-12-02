import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Basket")
class BasketTest {
    private final Basket basket = new Basket();

    @Test
    @DisplayName("adds up the quantity when the same product is added twice")
    void addsUpTheQuantity() {
        basket.add(new Sku("APPLE"), 2);
        basket.add(new Sku("APPLE"), 3);

        assertEquals(Map.of(new Sku("APPLE"), 5), basket.items());
    }

    @Test
    @DisplayName("keeps products in the order they were first added")
    void keepsTheOrder() {
        basket.add(new Sku("BREAD"), 1);
        basket.add(new Sku("APPLE"), 1);
        basket.add(new Sku("BREAD"), 1);

        assertEquals(List.of("BREAD", "APPLE"), basket.items().keySet().stream().map(Sku::code).toList());
    }

    @Test
    @DisplayName("rejects a quantity below one")
    void rejectsABadQuantity() {
        assertThrows(IllegalArgumentException.class, () -> basket.add(new Sku("APPLE"), 0));
    }
}
