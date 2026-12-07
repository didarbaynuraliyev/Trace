package dev.trace.judge;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import dev.trace.content.Language;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class DockerRunnerClientTest {

    @Nested
    class Command {
        private final Path job = Path.of("/data/jobs/42");
        private final List<String> command = DockerRunnerClient.command("trace-runner", "trace-job-42", "judge", job);

        private String after(String flag) {
            return command.get(command.indexOf(flag) + 1);
        }

        @Test
        void namesAndLabelsTheContainerSoItCanBeKilled() {
            assertEquals("trace-job-42", after("--name"));
            assertEquals(DockerRunnerClient.LABEL, after("--label"));
        }

        @Test
        void cutsTheNetworkAndRunsAsAnUnprivilegedUser() {
            assertEquals("none", after("--network"));
            assertEquals(DockerRunnerClient.SANDBOX_USER, after("--user"));
            assertEquals("ALL", after("--cap-drop"));
            assertEquals("no-new-privileges", after("--security-opt"));
        }

        @Test
        void capsMemoryProcessesAndFileSize() {
            assertEquals(after("--memory"), after("--memory-swap"));
            assertEquals("256", after("--pids-limit"));
            assertEquals("fsize=" + DockerRunnerClient.FILE_LIMIT_BYTES, after("--ulimit"));
            assertEquals("none", after("--log-driver"));
        }

        @Test
        void mountsTheJobReadOnlyExceptTheResultFile() {
            List<String> mounts = List.of(command.get(command.indexOf("-v") + 1), command.get(command.lastIndexOf("-v") + 1));
            assertEquals(List.of("/data/jobs/42:/job:ro", "/data/jobs/42/result.json:/job/result.json"), mounts);
            assertTrue(command.contains("--read-only"));
            assertTrue(command.contains("/job/work:rw,size=256m,mode=1777"));
            assertTrue(command.contains("/tmp:rw,exec,size=128m,mode=1777"));
        }

        @Test
        void neverPullsAMissingImageFromARegistry() {
            assertEquals("never", after("--pull"));
        }

        @Test
        void endsWithTheImageAndTheRunnerArguments() {
            assertEquals(List.of("trace-runner", "judge", "/job"), command.subList(command.size() - 3, command.size()));
        }
    }

    @Nested
    class Image {
        @Test
        void keepsTheBaseImageForJava() {
            assertEquals("trace-runner", DockerRunnerClient.image("trace-runner", Language.JAVA));
        }

        @Test
        void addsTheLanguageToTheBaseImageForEveryOtherLanguage() {
            assertEquals("trace-runner-python", DockerRunnerClient.image("trace-runner", Language.PYTHON));
            assertEquals("trace-runner-csharp", DockerRunnerClient.image("trace-runner", Language.CSHARP));
            assertEquals("trace-runner-typescript", DockerRunnerClient.image("trace-runner", Language.TYPESCRIPT));
            assertEquals("sandbox-python", DockerRunnerClient.image("sandbox", Language.PYTHON));
        }
    }
}
