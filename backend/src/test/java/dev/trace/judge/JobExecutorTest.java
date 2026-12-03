package dev.trace.judge;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import dev.trace.common.RunnerFailureException;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import java.nio.file.Path;
import java.time.Duration;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class JobExecutorTest {

    private static TraceProperties properties(RunnerMode mode) {
        return new TraceProperties(".", new TraceProperties.Runner(
                mode, "trace-runner", Duration.ofSeconds(30), Duration.ofSeconds(45), 2, 20));
    }

    private static final class FakeLocal extends LocalRunnerClient {
        private boolean ran;

        FakeLocal() {
            super(properties(RunnerMode.LOCAL));
        }

        @Override
        public boolean isAvailable() {
            return true;
        }

        @Override
        public String execute(String command, Path job, Duration timeout) {
            ran = true;
            return "local output";
        }
    }

    private static final class FakeDocker extends DockerRunnerClient {
        private final boolean available;

        FakeDocker(boolean available) {
            super(properties(RunnerMode.DOCKER));
            this.available = available;
        }

        @Override
        public boolean isAvailable() {
            return available;
        }

        @Override
        public String execute(String command, Path job, Duration timeout) {
            return "docker output";
        }
    }

    @Nested
    class Execute {
        @Test
        void neverFallsBackToTheLocalRunnerWhenDockerIsDown() {
            FakeLocal local = new FakeLocal();
            JobExecutor executor = new JobExecutor(properties(RunnerMode.DOCKER), local, new FakeDocker(false));
            RunnerFailureException e = assertThrows(RunnerFailureException.class,
                    () -> executor.execute("judge", Path.of("job"), Duration.ofSeconds(1)));
            assertEquals(JobExecutor.UNAVAILABLE, e.getMessage());
            assertFalse(local.ran);
        }

        @Test
        void returnsTheSandboxOutput() {
            JobExecutor executor = new JobExecutor(properties(RunnerMode.DOCKER), new FakeLocal(), new FakeDocker(true));
            assertEquals("docker output", executor.execute("judge", Path.of("job"), Duration.ofSeconds(1)));
        }

        @Test
        void usesTheLocalRunnerOnlyWhenAskedFor() {
            JobExecutor executor = new JobExecutor(properties(RunnerMode.LOCAL), new FakeLocal(), new FakeDocker(true));
            assertEquals("local output", executor.execute("judge", Path.of("job"), Duration.ofSeconds(1)));
        }
    }

    @Nested
    class Runner {
        @Test
        void isTheDockerSandboxByDefault() {
            FakeDocker docker = new FakeDocker(true);
            assertSame(docker, new JobExecutor(properties(RunnerMode.DOCKER), new FakeLocal(), docker).runner());
        }
    }
}
