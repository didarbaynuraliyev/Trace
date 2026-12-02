import java.util.HashMap;
import java.util.Map;

public final class PriceList {
    private final Map<Sku, Long> prices = new HashMap<>();

    public void set(Sku sku, long cents) {
        if (cents < 0) throw new IllegalArgumentException("A price can't be negative, got " + cents);
        prices.put(sku, cents);
    }

    public long priceOf(Sku sku) {
        Long cents = prices.get(sku);
        if (cents == null) throw new UnknownSkuException(sku);
        return cents;
    }
}
