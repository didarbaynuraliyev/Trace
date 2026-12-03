package dev.trace.judge;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import dev.trace.common.RunnerFailureException;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

class ProcessesTest {

    private static ProcessBuilder shell(String script) {
        return new ProcessBuilder("sh", "-c", script);
    }

    @Nested
    class Run {
        @Test
        void returnsTheExitCodeAndTheOutput() {
            Processes.Finished finished = Processes.run(shell("echo out; echo err >&2; exit 3"), Duration.ofSeconds(10), () -> { });
            assertEquals(3, finished.exitCode());
            assertEquals(List.of("out", "err"), finished.output().lines().toList());
        }

        @Test
        void keepsOnlyTheEndOfLongOutput() {
            String script = "head -c 200000 /dev/zero | tr '\\0' 'a'; printf END";
            String output = Processes.run(shell(script), Duration.ofSeconds(10), () -> { }).output();
            assertEquals(Processes.OUTPUT_LIMIT, output.length());
            assertTrue(output.endsWith("aEND"));
        }

        @Test
        @Timeout(10)
        void stopsAProcessThatRunsTooLongAndCallsTheTimeoutHook() {
            AtomicBoolean hookCalled = new AtomicBoolean();
            RunnerFailureException e = assertThrows(RunnerFailureException.class,
                    () -> Processes.run(shell("sleep 30"), Duration.ofMillis(200), () -> hookCalled.set(true)));
            assertTrue(hookCalled.get());
            assertEquals("The runner did not finish within 0 seconds", e.getMessage());
        }
    }

    @Nested
    class Succeeds {
        @Test
        void isTrueOnlyForExitCodeZero() {
            assertTrue(Processes.succeeds(List.of("sh", "-c", "exit 0"), Duration.ofSeconds(10)));
            assertFalse(Processes.succeeds(List.of("sh", "-c", "exit 1"), Duration.ofSeconds(10)));
        }

        @Test
        void isFalseWhenTheProgramDoesNotExist() {
            assertFalse(Processes.succeeds(List.of("no-such-program-for-trace"), Duration.ofSeconds(10)));
        }
    }
}
