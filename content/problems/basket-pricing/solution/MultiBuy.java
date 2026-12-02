public record MultiBuy(Sku sku, int buy) {

    public MultiBuy {
        if (sku == null) throw new IllegalArgumentException("An offer needs a SKU");
        if (buy < 1) throw new IllegalArgumentException("Buy at least 1 to get one free, got " + buy);
    }

    public int freeItems(int quantity) {
        return quantity / (buy + 1);
    }
}
