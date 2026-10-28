package dev.trace.runner;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.lang.reflect.InvocationTargetException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Callable;
import java.util.concurrent.atomic.AtomicReference;

final class Execution {
    private static final long STACK_BYTES = 256L << 20;
    private static final int STDOUT_LIMIT = 16_384;

    record Outcome(Object value, Throwable error, boolean timedOut, double millis, String stdout) {
    }

    private Execution() {
    }

    static Outcome run(Callable<Object> call, long limitMs) throws InterruptedException {
        AtomicReference<Object> value = new AtomicReference<>();
        AtomicReference<Throwable> error = new AtomicReference<>();
        Thread worker = new Thread(null, () -> capture(call, value, error), "solution", STACK_BYTES);
        worker.setDaemon(true);
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        PrintStream original = System.out;
        System.setOut(new PrintStream(new CappedStream(buffer, STDOUT_LIMIT), true, StandardCharsets.UTF_8));
        long start = System.nanoTime();
        try {
            worker.start();
            worker.join(limitMs);
        } finally {
            System.setOut(original);
        }
        double millis = (System.nanoTime() - start) / 1e6;
        String stdout = buffer.toString(StandardCharsets.UTF_8);
        return new Outcome(value.get(), unwrap(error.get()), worker.isAlive(), millis, stdout);
    }

    static Throwable unwrap(Throwable t) {
        Throwable current = t;
        while (current instanceof InvocationTargetException ite && ite.getCause() != null) current = ite.getCause();
        return current;
    }

    private static void capture(Callable<Object> call, AtomicReference<Object> value, AtomicReference<Throwable> error) {
        try {
            value.set(call.call());
        } catch (Throwable t) {
            error.set(t);
        }
    }
}
