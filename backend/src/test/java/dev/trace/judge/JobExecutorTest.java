package dev.trace.judge;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import dev.trace.common.RunnerFailureException;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import dev.trace.content.Language;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Set;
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
        public boolean isAvailable(Language language) {
            return true;
        }

        @Override
        public String execute(String command, Path job, Duration timeout, Language language) {
            ran = true;
            return "local output";
        }
    }

    private static final class FakeDocker extends DockerRunnerClient {
        private final Set<Language> built;
        private Language ran;

        FakeDocker(Set<Language> built) {
            super(properties(RunnerMode.DOCKER));
            this.built = built;
        }

        FakeDocker(boolean available) {
            this(available ? Set.of(Language.values()) : Set.of());
        }

        @Override
        public boolean isAvailable(Language language) {
            return built.contains(language);
        }

        @Override
        public String execute(String command, Path job, Duration timeout, Language language) {
            ran = language;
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
                    () -> executor.execute("judge", Path.of("job"), Duration.ofSeconds(1), Language.JAVA));
            assertEquals(JobExecutor.UNAVAILABLE, e.getMessage());
            assertFalse(local.ran);
        }

        @Test
        void returnsTheSandboxOutput() {
            JobExecutor executor = new JobExecutor(properties(RunnerMode.DOCKER), new FakeLocal(), new FakeDocker(true));
            assertEquals("docker output", executor.execute("judge", Path.of("job"), Duration.ofSeconds(1), Language.JAVA));
        }

        @Test
        void handsTheLanguageToTheSandbox() {
            FakeDocker docker = new FakeDocker(true);
            JobExecutor executor = new JobExecutor(properties(RunnerMode.DOCKER), new FakeLocal(), docker);

            executor.execute("judge", Path.of("job"), Duration.ofSeconds(1), Language.CSHARP);

            assertEquals(Language.CSHARP, docker.ran);
        }

        @Test
        void refusesALanguageWhoseSandboxIsNotBuilt() {
            FakeDocker docker = new FakeDocker(Set.of(Language.JAVA));
            JobExecutor executor = new JobExecutor(properties(RunnerMode.DOCKER), new FakeLocal(), docker);

            RunnerFailureException e = assertThrows(RunnerFailureException.class,
                    () -> executor.execute("judge", Path.of("job"), Duration.ofSeconds(1), Language.PYTHON));

            assertEquals(JobExecutor.UNAVAILABLE, e.getMessage());
            assertEquals(null, docker.ran);
        }

        @Test
        void usesTheLocalRunnerOnlyWhenAskedFor() {
            JobExecutor executor = new JobExecutor(properties(RunnerMode.LOCAL), new FakeLocal(), new FakeDocker(true));
            assertEquals("local output", executor.execute("judge", Path.of("job"), Duration.ofSeconds(1), Language.JAVA));
        }
    }

    @Nested
    class Runner {
        @Test
        void isTheDockerSandboxByDefault() {
            FakeDocker docker = new FakeDocker(true);
            assertSame(docker, new JobExecutor(properties(RunnerMode.DOCKER), new FakeLocal(), docker).runner());
        }

        @Test
        void runsEveryLanguageInTheSandboxButOnlyJavaLocally() {
            assertEquals(List.of(Language.values()), new FakeDocker(true).languages());
            assertEquals(List.of(Language.JAVA), new FakeLocal().languages());
        }
    }
}
