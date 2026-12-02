public class UnknownSkuException extends RuntimeException {

    public UnknownSkuException(Sku sku) {
        super("No price for " + sku);
    }
}
