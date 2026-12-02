public class UnknownAccountException extends RuntimeException {

    public UnknownAccountException(String id) {
        super("No account " + id);
    }
}
