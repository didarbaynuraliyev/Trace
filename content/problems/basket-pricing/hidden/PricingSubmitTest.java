import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Submit checks")
class PricingSubmitTest {

    @Test
    @DisplayName("does not let callers change the basket through items()")
    void itemsCannotChangeTheBasket() {
        Basket basket = new Basket();
        basket.add(new Sku("APPLE"), 2);
        Map<Sku, Integer> items = basket.items();

        try {
            items.clear();
        } catch (UnsupportedOperationException expected) {
        }

        assertEquals(Map.of(new Sku("APPLE"), 2), basket.items());
    }

    @Test
    @DisplayName("prices a bulk order worth more than 21 million")
    void pricesABulkOrder() {
        PriceList prices = new PriceList();
        prices.set(new Sku("SERVER"), 1_500_000);
        Basket basket = new Basket();
        basket.add(new Sku("SERVER"), 2_000);

        assertEquals(3_000_000_000L, new Checkout(prices, List.of(), 0, 0).subtotal(basket));
    }

    @Test
    @DisplayName("uses the best of several offers on one product")
    void usesTheBestOffer() {
        PriceList prices = new PriceList();
        prices.set(new Sku("APPLE"), 50);
        Basket basket = new Basket();
        basket.add(new Sku("APPLE"), 6);
        Checkout checkout = new Checkout(prices, List.of(new MultiBuy(new Sku("APPLE"), 3), new MultiBuy(new Sku("APPLE"), 2)), 0, 0);

        assertEquals(200, checkout.subtotal(basket));
    }

    @Test
    @DisplayName("rounds half a cent of discount up")
    void roundsHalfACentUp() {
        assertEquals(1, Money.percentOf(25, 2));
        assertEquals(0, Money.percentOf(24, 2));
    }

    @Test
    @DisplayName("treats two SKUs with the same code as one product")
    void treatsEqualSkusAsOne() {
        assertEquals(1, new HashSet<>(List.of(new Sku("A"), new Sku("A"))).size());
    }

    @Test
    @DisplayName("totals an empty basket at zero")
    void totalsAnEmptyBasket() {
        assertEquals(0, new Checkout(new PriceList(), List.of(), 15, 825).total(new Basket()));
    }
}
