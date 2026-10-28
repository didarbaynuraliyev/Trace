package dev.trace.judge;

import dev.trace.common.RunnerFailureException;
import dev.trace.config.TraceProperties;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class JobExecutor {
    private static final Duration SELECTION_CACHE = Duration.ofSeconds(30);

    private final TraceProperties properties;
    private final LocalRunnerClient local;
    private final DockerRunnerClient docker;
    private final Semaphore slots;
    private volatile RunnerClient selected;
    private volatile Instant selectedAt = Instant.EPOCH;

    public JobExecutor(TraceProperties properties, LocalRunnerClient local, DockerRunnerClient docker) {
        this.properties = properties;
        this.local = local;
        this.docker = docker;
        this.slots = new Semaphore(Math.max(1, properties.runner().maxParallel()));
    }

    public void execute(String command, Path job, Duration timeout) {
        RunnerClient runner = runner();
        acquire(timeout);
        try {
            runner.execute(command, job, timeout);
        } finally {
            slots.release();
        }
    }

    public RunnerClient runner() {
        RunnerClient runner = switch (properties.runner().mode()) {
            case "local" -> local;
            case "docker" -> docker;
            default -> autoSelected();
        };
        if (!runner.isAvailable()) {
            throw new RunnerFailureException("The " + runner.name() + " runner is not available. Run ./trace.sh build first.");
        }
        return runner;
    }

    private RunnerClient autoSelected() {
        if (selected == null || Instant.now().isAfter(selectedAt.plus(SELECTION_CACHE))) {
            selected = docker.isAvailable() ? docker : local;
            selectedAt = Instant.now();
            log.info("Using the {} runner", selected.name());
        }
        return selected;
    }

    private void acquire(Duration timeout) {
        try {
            if (!slots.tryAcquire(timeout.toMillis(), TimeUnit.MILLISECONDS)) {
                throw new RunnerFailureException("The runner is busy, try again in a moment");
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RunnerFailureException("Interrupted while waiting for the runner", e);
        }
    }
}
