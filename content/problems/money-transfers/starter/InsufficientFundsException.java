public class InsufficientFundsException extends RuntimeException {

    public InsufficientFundsException(String account, long balance, long amount) {
        super("Account " + account + " has " + balance + " but the transfer needs " + amount);
    }
}
