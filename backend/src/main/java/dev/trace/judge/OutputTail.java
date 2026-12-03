package dev.trace.judge;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import lombok.extern.slf4j.Slf4j;

@Slf4j
final class OutputTail {
    private static final Duration FINISH_WAIT = Duration.ofSeconds(2);
    private static final int CHUNK_BYTES = 8192;

    private final int limit;
    private final Thread reader;
    private byte[] kept = new byte[0];

    private OutputTail(InputStream in, int limit) {
        this.limit = limit;
        this.reader = Thread.ofPlatform().daemon().name("runner-output").unstarted(() -> read(in));
    }

    static OutputTail drain(InputStream in, int limit) {
        OutputTail tail = new OutputTail(in, limit);
        tail.reader.start();
        return tail;
    }

    String text() {
        try {
            reader.join(FINISH_WAIT);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return new String(snapshot(), StandardCharsets.UTF_8);
    }

    private void read(InputStream in) {
        byte[] chunk = new byte[CHUNK_BYTES];
        try (in) {
            int count;
            while ((count = in.read(chunk)) != -1) keep(chunk, count);
        } catch (IOException e) {
            log.debug("Runner output closed early", e);
        }
    }

    private synchronized void keep(byte[] chunk, int count) {
        int fromChunk = Math.min(count, limit);
        int fromKept = Math.min(kept.length, limit - fromChunk);
        byte[] next = new byte[fromKept + fromChunk];
        System.arraycopy(kept, kept.length - fromKept, next, 0, fromKept);
        System.arraycopy(chunk, count - fromChunk, next, fromKept, fromChunk);
        kept = next;
    }

    private synchronized byte[] snapshot() {
        return kept.clone();
    }
}
