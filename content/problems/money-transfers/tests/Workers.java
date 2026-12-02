import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

final class Workers {

    private Workers() {
    }

    static boolean tryTransfer(Bank bank, String from, String to, long amount) {
        try {
            bank.transfer(from, to, amount);
            return true;
        } catch (InsufficientFundsException e) {
            return false;
        }
    }

    static void runTogether(List<Runnable> jobs) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(jobs.size());
        try {
            List<Future<?>> running = new ArrayList<>();
            for (Runnable job : jobs) running.add(pool.submit(job));
            for (Future<?> job : running) job.get();
        } finally {
            pool.shutdownNow();
        }
    }

    static List<String> open(Bank bank, int accounts, long balance) {
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < accounts; i++) {
            ids.add("acc-" + i);
            bank.open("acc-" + i, balance);
        }
        return ids;
    }
}
