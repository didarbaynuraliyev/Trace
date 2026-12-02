public final class Sku {
    private final String code;

    public Sku(String code) {
        if (code == null || code.isBlank()) throw new IllegalArgumentException("A SKU needs a code");
        this.code = code;
    }

    public String code() {
        return code;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof Sku sku && code.equals(sku.code);
    }

    @Override
    public int hashCode() {
        return code.hashCode();
    }

    @Override
    public String toString() {
        return code;
    }
}
