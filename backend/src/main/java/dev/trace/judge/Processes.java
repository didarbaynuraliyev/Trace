package dev.trace.judge;

import dev.trace.common.RunnerFailureException;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;

final class Processes {
    static final int OUTPUT_LIMIT = 16_384;

    record Finished(int exitCode, String output) {
    }

    private Processes() {
    }

    static Finished run(ProcessBuilder builder, Duration timeout, Runnable onTimeout) {
        Process process = start(builder.redirectErrorStream(true));
        OutputTail output = OutputTail.drain(process.getInputStream(), OUTPUT_LIMIT);
        try {
            if (!process.waitFor(timeout.toMillis(), TimeUnit.MILLISECONDS)) {
                stop(process, onTimeout);
                throw new RunnerFailureException("The runner did not finish within " + timeout.toSeconds() + " seconds");
            }
            return new Finished(process.exitValue(), output.text());
        } catch (InterruptedException e) {
            stop(process, onTimeout);
            Thread.currentThread().interrupt();
            throw new RunnerFailureException("Interrupted while waiting for the runner", e);
        }
    }

    static Finished run(List<String> command, Duration timeout) {
        return run(new ProcessBuilder(command), timeout, () -> { });
    }

    static boolean succeeds(List<String> command, Duration timeout) {
        try {
            return run(command, timeout).exitCode() == 0;
        } catch (RunnerFailureException e) {
            return false;
        }
    }

    private static Process start(ProcessBuilder builder) {
        try {
            return builder.start();
        } catch (IOException e) {
            throw new RunnerFailureException("Cannot start " + builder.command().get(0), e);
        }
    }

    private static void stop(Process process, Runnable onTimeout) {
        process.descendants().forEach(ProcessHandle::destroyForcibly);
        process.destroyForcibly();
        onTimeout.run();
    }
}
