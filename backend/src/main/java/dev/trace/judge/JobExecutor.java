package dev.trace.judge;

import dev.trace.common.RunnerFailureException;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import dev.trace.content.Language;
import java.nio.file.Path;
import java.time.Duration;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class JobExecutor {
    static final String UNAVAILABLE = "Running code is not available right now. Try again in a few minutes.";

    private final RunnerMode mode;
    private final RunnerClient runner;
    private final DockerRunnerClient docker;
    private final Semaphore slots;

    public JobExecutor(TraceProperties properties, LocalRunnerClient local, DockerRunnerClient docker) {
        this.mode = properties.runner().mode();
        this.runner = mode == RunnerMode.LOCAL ? local : docker;
        this.docker = docker;
        this.slots = new Semaphore(Math.max(1, properties.runner().maxParallel()));
    }

    @EventListener(ApplicationReadyEvent.class)
    public void checkRunner() {
        if (mode == RunnerMode.LOCAL) {
            log.warn("TRACE_RUNNER=local: submitted code runs on this computer without a sandbox. Use it only for your own code.");
            return;
        }
        docker.removeLeftovers();
        if (!docker.isAvailable(Language.JAVA)) {
            logUnavailable(Language.JAVA);
            return;
        }
        log.info("Submitted code runs in the Docker sandbox");
        for (Language language : docker.languages()) {
            if (language != Language.JAVA && !docker.isAvailable(language)) {
                log.info("There is no {} sandbox image ({}), so {} code will not run yet", language.label(), docker.image(language),
                        language.label());
            }
        }
    }

    public String execute(String command, Path job, Duration timeout, Language language) {
        RunnerClient available = runner(language);
        acquire(timeout);
        try {
            return available.execute(command, job, timeout, language);
        } finally {
            slots.release();
        }
    }

    public RunnerClient runner() {
        return runner(Language.JAVA);
    }

    private RunnerClient runner(Language language) {
        if (!runner.isAvailable(language)) {
            logUnavailable(language);
            throw new RunnerFailureException(UNAVAILABLE);
        }
        return runner;
    }

    private void logUnavailable(Language language) {
        if (mode == RunnerMode.LOCAL) log.error("The local runner is missing. Run ./trace.sh build.");
        else if (language == Language.JAVA) {
            log.error("The Docker sandbox is not available, so no code will run. Start Docker, then run ./trace.sh docker.");
        } else {
            log.error("The {} sandbox image {} is not available, so {} code will not run. Start Docker and build it.",
                    language.label(), docker.image(language), language.label());
        }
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
