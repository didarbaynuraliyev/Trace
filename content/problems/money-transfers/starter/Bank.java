public final class Bank {

    public void open(String id, long balance) {
        throw new UnsupportedOperationException("Stage 1: open an account");
    }

    public long balance(String id) {
        throw new UnsupportedOperationException("Stage 1: read a balance");
    }

    public void transfer(String from, String to, long amount) {
        throw new UnsupportedOperationException("Stage 1: move money");
    }

    public long total() {
        throw new UnsupportedOperationException("Stage 1: add up every balance");
    }
}
