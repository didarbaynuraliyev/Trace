package dev.trace.judge;

import java.nio.file.Path;
import java.time.Duration;

public interface RunnerClient {

    String name();

    boolean isAvailable();

    String execute(String command, Path job, Duration timeout);
}
