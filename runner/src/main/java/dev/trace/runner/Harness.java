package dev.trace.runner;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

final class Harness implements AutoCloseable {
    private static final Logger log = LoggerFactory.getLogger(Harness.class);
    private static final int STDERR_LIMIT = 16_384;
    private static final long EXIT_WAIT_MS = 2_000;

    record Reply(Map<String, Object> message, boolean timedOut, Integer exitCode, double millis) {
        boolean ended() {
            return exitCode != null;
        }
    }

    private record Line(String text) {
    }

    private final Process process;
    private final Writer requests;
    private final BlockingQueue<Line> replies = new LinkedBlockingQueue<>();
    private final ByteArrayOutputStream errors = new ByteArrayOutputStream();

    private Harness(Process process) {
        this.process = process;
        this.requests = new BufferedWriter(new OutputStreamWriter(process.getOutputStream(), StandardCharsets.UTF_8));
    }

    static Harness start(ProcessBuilder builder) throws IOException {
        Harness harness = new Harness(builder.start());
        daemon("harness-replies", harness::readReplies);
        daemon("harness-errors", harness::readErrors);
        return harness;
    }

    Reply request(Object message, long waitMs) throws InterruptedException {
        long start = System.nanoTime();
        if (!send(message)) return ended(start);
        Line line = replies.poll(waitMs, TimeUnit.MILLISECONDS);
        if (line == null) {
            process.destroyForcibly();
            return new Reply(null, true, null, millisSince(start));
        }
        if (line.text() == null) return ended(start);
        return new Reply(Json.parseObject(line.text()), false, null, millisSince(start));
    }

    String errors() {
        synchronized (errors) {
            return errors.toString(StandardCharsets.UTF_8);
        }
    }

    @Override
    public void close() {
        process.destroyForcibly();
        try {
            process.waitFor(EXIT_WAIT_MS, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private boolean send(Object message) {
        try {
            requests.write(Json.write(message));
            requests.write('\n');
            requests.flush();
            return true;
        } catch (IOException e) {
            log.debug("The harness stopped reading", e);
            return false;
        }
    }

    private Reply ended(long start) throws InterruptedException {
        process.waitFor(EXIT_WAIT_MS, TimeUnit.MILLISECONDS);
        int code = process.isAlive() ? -1 : process.exitValue();
        if (!errors().isBlank()) log.debug("Harness stderr: {}", errors());
        return new Reply(null, false, code, millisSince(start));
    }

    private void readReplies() {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
            for (String text = reader.readLine(); text != null; text = reader.readLine()) replies.add(new Line(text));
        } catch (IOException e) {
            log.debug("The harness output closed", e);
        } finally {
            replies.add(new Line(null));
        }
    }

    private void readErrors() {
        byte[] chunk = new byte[4096];
        try (InputStream in = process.getErrorStream()) {
            for (int n = in.read(chunk); n >= 0; n = in.read(chunk)) keep(chunk, n);
        } catch (IOException e) {
            log.debug("The harness error output closed", e);
        }
    }

    private void keep(byte[] chunk, int n) {
        synchronized (errors) {
            int room = Math.max(0, Math.min(n, STDERR_LIMIT - errors.size()));
            errors.write(chunk, 0, room);
        }
    }

    private static void daemon(String name, Runnable task) {
        Thread thread = new Thread(task, name);
        thread.setDaemon(true);
        thread.start();
    }

    private static double millisSince(long start) {
        return (System.nanoTime() - start) / 1e6;
    }
}
