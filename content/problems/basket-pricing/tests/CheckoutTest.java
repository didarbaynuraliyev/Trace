import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Checkout")
class CheckoutTest {
    private final PriceList prices = new PriceList();

    CheckoutTest() {
        prices.set(new Sku("APPLE"), 50);
        prices.set(new Sku("BREAD"), 220);
        prices.set(new Sku("KETTLE"), 10_000);
    }

    @Test
    @DisplayName("prices a basket from the price list")
    void pricesABasket() {
        Basket basket = new Basket();
        basket.add(new Sku("APPLE"), 3);
        basket.add(new Sku("BREAD"), 1);

        assertEquals(370, new Checkout(prices, List.of(), 0, 0).subtotal(basket));
    }

    @Test
    @DisplayName("takes free items off the subtotal")
    void takesFreeItemsOff() {
        Basket basket = new Basket();
        basket.add(new Sku("APPLE"), 6);
        Checkout checkout = new Checkout(prices, List.of(new MultiBuy(new Sku("APPLE"), 2)), 0, 0);

        assertEquals(200, checkout.subtotal(basket));
    }

    @Test
    @DisplayName("applies the basket discount first, then tax on what is left")
    void discountsBeforeTax() {
        Basket basket = new Basket();
        basket.add(new Sku("KETTLE"), 1);
        Checkout checkout = new Checkout(prices, List.of(), 10, 825);

        assertEquals(9_743, checkout.total(basket));
    }

    @Test
    @DisplayName("fails for a product with no price")
    void failsWithoutAPrice() {
        Basket basket = new Basket();
        basket.add(new Sku("CAVIAR"), 1);

        assertThrows(UnknownSkuException.class, () -> new Checkout(prices, List.of(), 0, 0).subtotal(basket));
    }
}
