import java.util.List;
import java.util.Map;

public final class Checkout {
    private final PriceList prices;
    private final List<MultiBuy> offers;
    private final int discountPercent;
    private final int taxBasisPoints;

    public Checkout(PriceList prices, List<MultiBuy> offers, int discountPercent, int taxBasisPoints) {
        if (discountPercent < 0 || discountPercent > 100) {
            throw new IllegalArgumentException("A discount is between 0 and 100 percent, got " + discountPercent);
        }
        if (taxBasisPoints < 0) throw new IllegalArgumentException("A tax rate can't be negative, got " + taxBasisPoints);
        this.prices = prices;
        this.offers = List.copyOf(offers);
        this.discountPercent = discountPercent;
        this.taxBasisPoints = taxBasisPoints;
    }

    public long subtotal(Basket basket) {
        long sum = 0;
        for (Map.Entry<Sku, Integer> item : basket.items().entrySet()) {
            int paid = item.getValue() - freeItems(item.getKey(), item.getValue());
            sum += prices.priceOf(item.getKey()) * paid;
        }
        return sum;
    }

    public long total(Basket basket) {
        long subtotal = subtotal(basket);
        long discounted = subtotal - Money.percentOf(subtotal, discountPercent);
        long tax = Money.applyRate(discounted, taxBasisPoints);
        return discounted + tax;
    }

    private int freeItems(Sku sku, int quantity) {
        int free = 0;
        for (MultiBuy offer : offers) {
            if (offer.sku().equals(sku)) free = Math.max(free, offer.freeItems(quantity));
        }
        return free;
    }
}
