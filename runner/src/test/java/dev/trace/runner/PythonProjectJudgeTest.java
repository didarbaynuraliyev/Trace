package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.api.io.TempDir;

class PythonProjectJudgeTest {
    private static final String COUNTER = """
            class Counter:
                def __init__(self):
                    self._value = 0

                def add(self, n: int) -> None:
                    if n < 0:
                        raise ValueError(f"negative {n}")
                    self._value += n

                def value(self) -> int:
                    return self._value
            """;
    private static final String COUNTER_TEST = """
            from counter import Counter


            class TestCounting:
                \"""Stage 1: counting\"""

                def test_starts_at_zero(self):
                    \"""starts at zero\"""
                    assert Counter().value() == 0

                def test_adds_up(self):
                    counter = Counter()
                    counter.add(2)
                    counter.add(3)
                    print("sum", counter.value())
                    assert counter.value() == 5
            """;
    private static final String HIDDEN_TEST = """
            from counter import Counter


            def test_ignores_zero():
                counter = Counter()
                counter.add(0)
                assert counter.value() == 0
            """;

    @TempDir
    Path job;

    @BeforeAll
    static void needsPytest() {
        assumeTrue(Tools.available("python3", "-c", "import pytest"), "pytest is not installed for python3");
    }

    private Map<String, Object> judge(String mode, String counter, String hidden) throws Exception {
        write("user/counter.py", counter);
        write("tests/test_counter.py", COUNTER_TEST);
        if (hidden != null) write("hidden/test_counter_hidden.py", hidden);
        return judge(mode);
    }

    private Map<String, Object> judge(String mode) throws Exception {
        Map<String, Object> spec = new LinkedHashMap<>();
        spec.put("kind", "project");
        spec.put("language", "python");
        spec.put("mode", mode);
        spec.put("timeLimitMs", 500);
        Jobs.write(job.resolve("job.json"), spec);
        return Judge.run(job).result();
    }

    private void write(String file, String text) throws IOException {
        Files.createDirectories(job.resolve(file).getParent());
        Files.writeString(job.resolve(file), text);
    }

    private static Map<String, Object> test(Map<String, Object> result, String label) {
        return Jobs.maps(result.get("tests")).stream().filter(t -> label.equals(t.get("label"))).findFirst().orElseThrow();
    }

    @Nested
    class Run {
        @Test
        void acceptsWhenEveryTestPasses() throws Exception {
            Map<String, Object> result = judge("run", COUNTER, null);
            assertEquals("accepted", result.get("status"));
            assertEquals(2L, result.get("passed"));
            assertEquals(2, result.get("total"));
            assertEquals("Stage 1: counting", test(result, "starts at zero").get("group"));
        }

        @Test
        void keepsEachTestsOutputApart() throws Exception {
            Map<String, Object> result = judge("run", COUNTER, null);
            assertEquals("sum 5\n", test(result, "adds up").get("stdout"));
            assertNull(test(result, "starts at zero").get("stdout"));
        }

        @Test
        void pointsAFailedAssertionAtTheTestLine() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("self._value += n", "self._value = n"), null);
            Map<String, Object> failed = test(result, "adds up");
            assertEquals("wrong_answer", result.get("status"));
            assertEquals("wrong_answer", failed.get("status"));
            assertTrue(String.valueOf(failed.get("error")).startsWith("assert 3 == 5"), String.valueOf(failed.get("error")));
            assertEquals("test_counter.py", failed.get("errorFile"));
            assertEquals(16L, failed.get("errorLine"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
        }

        @Test
        void pointsAnExceptionAtTheEditableFile() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("n < 0", "n > 2"), null);
            Map<String, Object> failed = test(result, "adds up");
            assertEquals("runtime_error", failed.get("status"));
            assertEquals("ValueError: negative 3", failed.get("error"));
            assertEquals("counter.py", failed.get("errorFile"));
            assertEquals(7L, failed.get("errorLine"));
        }

        @Test
        @Timeout(30)
        void stopsASlowTestAndRunsTheRest() throws Exception {
            String spinning = COUNTER.replace("self._value += n", "while n == 3:\n            pass\n        self._value += n");
            Map<String, Object> result = judge("run", spinning, null);
            assertEquals("time_limit", result.get("status"));
            assertEquals("time_limit", test(result, "adds up").get("status"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
        }

        @Test
        void reportsSyntaxErrorsWithTheirPosition() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("def value(self) -> int:", "def value(self) -> int"), null);
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("counter.py", error.get("file"));
            assertEquals(10L, error.get("line"));
        }

        @Test
        void reportsAModuleThatFailsToLoadAsACompileError() throws Exception {
            Map<String, Object> result = judge("run", COUNTER + "\nbroken = Counter().missing\n", null);
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("counter.py", error.get("file"));
            assertEquals(13L, error.get("line"));
            assertEquals("AttributeError: 'Counter' object has no attribute 'missing'", error.get("message"));
        }

        @Test
        void reportsTestsInTheOrderTheyAreWritten() throws Exception {
            write("user/counter.py", COUNTER);
            write("tests/test_counter.py", COUNTER_TEST.replace("    def test_adds_up(self):",
                    "    def test_zero_plus_zero(self):\n        assert Counter().value() == 0\n\n    def test_adds_up(self):"));
            List<Object> labels = Jobs.maps(judge("run").get("tests")).stream().map(t -> t.get("label")).toList();
            assertEquals(List.of("starts at zero", "zero plus zero", "adds up"), labels);
        }

        @Test
        void leavesHiddenTestsOutWhenTheyAreNotInTheJob() throws Exception {
            Map<String, Object> result = judge("run", COUNTER, null);
            assertTrue(Jobs.maps(result.get("tests")).stream().noneMatch(t -> Boolean.TRUE.equals(t.get("hidden"))));
        }
    }

    @Nested
    class Submit {
        @Test
        void runsHiddenTestsWithoutShowingTheirLines() throws Exception {
            Map<String, Object> result = judge("submit", COUNTER, HIDDEN_TEST.replace("value() == 0", "value() == 1"));
            Map<String, Object> hidden = test(result, "ignores zero");
            assertEquals("wrong_answer", result.get("status"));
            assertEquals(true, hidden.get("hidden"));
            assertFalse(hidden.containsKey("errorFile"));
            assertEquals(3, result.get("total"));
        }

        @Test
        void acceptsWhenHiddenTestsPassToo() throws Exception {
            Map<String, Object> result = judge("submit", COUNTER, HIDDEN_TEST);
            assertEquals("accepted", result.get("status"));
            assertEquals(List.of(false, false, true), Jobs.maps(result.get("tests")).stream()
                    .map(t -> t.get("hidden")).sorted().toList());
        }
    }
}
