package dev.trace.judge;

import dev.trace.common.RunnerFailureException;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.TimeUnit;

final class Processes {
    private Processes() {
    }

    static int run(ProcessBuilder builder, Duration timeout) {
        try {
            Process process = builder.start();
            if (!process.waitFor(timeout.toMillis(), TimeUnit.MILLISECONDS)) {
                process.destroyForcibly();
                throw new RunnerFailureException("The runner did not finish within " + timeout.toSeconds() + " seconds");
            }
            return process.exitValue();
        } catch (IOException e) {
            throw new RunnerFailureException("Cannot start " + builder.command().get(0), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RunnerFailureException("Interrupted while waiting for the runner", e);
        }
    }

    static boolean succeeds(List<String> command, Duration timeout) {
        try {
            ProcessBuilder builder = new ProcessBuilder(command).redirectErrorStream(true)
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD);
            return run(builder, timeout) == 0;
        } catch (RunnerFailureException e) {
            return false;
        }
    }
}
