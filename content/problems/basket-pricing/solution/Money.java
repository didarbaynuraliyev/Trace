public final class Money {

    private Money() {
    }

    public static long percentOf(long cents, int percent) {
        return (cents * percent + 50) / 100;
    }

    public static long applyRate(long cents, int basisPoints) {
        return (cents * basisPoints + 5_000) / 10_000;
    }
}
