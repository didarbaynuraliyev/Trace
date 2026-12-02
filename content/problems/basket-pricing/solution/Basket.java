import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public final class Basket {
    private final Map<Sku, Integer> quantities = new LinkedHashMap<>();

    public void add(Sku sku, int quantity) {
        if (quantity < 1) throw new IllegalArgumentException("Quantity must be at least 1, got " + quantity);
        quantities.merge(sku, quantity, Integer::sum);
    }

    public Map<Sku, Integer> items() {
        return Collections.unmodifiableMap(new LinkedHashMap<>(quantities));
    }
}
