import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.locks.ReadWriteLock;
import java.util.concurrent.locks.ReentrantReadWriteLock;

public final class Bank {
    private final Map<String, Account> accounts = new ConcurrentHashMap<>();
    private final ReadWriteLock books = new ReentrantReadWriteLock();

    public void open(String id, long balance) {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("An account needs an id");
        if (balance < 0) throw new IllegalArgumentException("An opening balance can't be negative, got " + balance);
        books.readLock().lock();
        try {
            if (accounts.putIfAbsent(id, new Account(id, balance)) != null) {
                throw new IllegalArgumentException("Account " + id + " already exists");
            }
        } finally {
            books.readLock().unlock();
        }
    }

    public long balance(String id) {
        Account account = find(id);
        synchronized (account) {
            return account.balance;
        }
    }

    public void transfer(String from, String to, long amount) {
        if (amount <= 0) throw new IllegalArgumentException("Transfer a positive amount, got " + amount);
        Account source = find(from);
        Account target = find(to);
        if (source == target) throw new IllegalArgumentException("Can't transfer from an account to itself");
        Account first = source.id.compareTo(target.id) < 0 ? source : target;
        Account second = first == source ? target : source;
        books.readLock().lock();
        try {
            synchronized (first) {
                synchronized (second) {
                    move(source, target, amount);
                }
            }
        } finally {
            books.readLock().unlock();
        }
    }

    public long total() {
        books.writeLock().lock();
        try {
            long sum = 0;
            for (Account account : accounts.values()) sum = Math.addExact(sum, account.balance);
            return sum;
        } finally {
            books.writeLock().unlock();
        }
    }

    private static void move(Account source, Account target, long amount) {
        if (source.balance < amount) throw new InsufficientFundsException(source.id, source.balance, amount);
        target.balance = Math.addExact(target.balance, amount);
        source.balance -= amount;
    }

    private Account find(String id) {
        Account account = id == null ? null : accounts.get(id);
        if (account == null) throw new UnknownAccountException(id);
        return account;
    }

    private static final class Account {
        private final String id;
        private long balance;

        private Account(String id, long balance) {
            this.id = id;
            this.balance = balance;
        }
    }
}
