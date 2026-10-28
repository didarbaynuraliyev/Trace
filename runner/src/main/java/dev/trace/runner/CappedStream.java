package dev.trace.runner;

import java.io.IOException;
import java.io.OutputStream;

final class CappedStream extends OutputStream {
    private final OutputStream target;
    private final int limit;
    private int written;

    CappedStream(OutputStream target, int limit) {
        this.target = target;
        this.limit = limit;
    }

    @Override
    public void write(int b) throws IOException {
        if (written++ < limit) target.write(b);
    }

    @Override
    public void write(byte[] b, int off, int len) throws IOException {
        int room = Math.max(0, Math.min(len, limit - written));
        if (room > 0) target.write(b, off, room);
        written += len;
    }
}
