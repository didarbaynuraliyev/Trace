package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ProjectJudgeTest {
    private static final String COUNTER = """
            public class Counter {
                private int value;
                public void add(int n) {
                    if (n < 0) throw new IllegalArgumentException("negative " + n);
                    value += n;
                }
                public int value() { return value; }
            }
            """;
    private static final String COUNTER_TEST = """
            import static org.junit.jupiter.api.Assertions.assertEquals;
            import org.junit.jupiter.api.DisplayName;
            import org.junit.jupiter.api.Test;

            @DisplayName("Stage 1: counting")
            class CounterTest {
                @Test
                @DisplayName("starts at zero")
                void startsAtZero() {
                    assertEquals(0, new Counter().value());
                }

                @Test
                void addsUp() {
                    Counter c = new Counter();
                    c.add(2);
                    c.add(3);
                    System.out.println("sum " + c.value());
                    assertEquals(5, c.value());
                }
            }
            """;
    private static final String HIDDEN_TEST = """
            import static org.junit.jupiter.api.Assertions.assertEquals;
            import org.junit.jupiter.api.Test;

            class CounterHiddenTest {
                @Test
                void ignoresZero() {
                    Counter c = new Counter();
                    c.add(0);
                    assertEquals(0, c.value());
                }
            }
            """;

    @TempDir
    Path job;

    private Map<String, Object> judge(String mode, String counter, String hidden) throws Exception {
        write("user/Counter.java", counter);
        write("tests/CounterTest.java", COUNTER_TEST);
        if (hidden != null) write("hidden/CounterHiddenTest.java", hidden);
        Map<String, Object> spec = new LinkedHashMap<>();
        spec.put("kind", "project");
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
            assertEquals("sum 5\n", test(result, "addsUp").get("stdout"));
            assertNull(test(result, "starts at zero").get("stdout"));
        }

        @Test
        void pointsAFailedAssertionAtTheTestLine() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("value += n;", "value = n;"), null);
            Map<String, Object> failed = test(result, "addsUp");
            assertEquals("wrong_answer", result.get("status"));
            assertEquals("wrong_answer", failed.get("status"));
            assertEquals("expected: <5> but was: <3>", failed.get("error"));
            assertEquals("CounterTest.java", failed.get("errorFile"));
            assertEquals(19, failed.get("errorLine"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
        }

        @Test
        void pointsAnExceptionAtTheEditableFile() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("n < 0", "n > 2"), null);
            Map<String, Object> failed = test(result, "addsUp");
            assertEquals("runtime_error", failed.get("status"));
            assertEquals("java.lang.IllegalArgumentException: negative 3", failed.get("error"));
            assertEquals("Counter.java", failed.get("errorFile"));
            assertEquals(4, failed.get("errorLine"));
        }

        @Test
        void stopsASlowTestAndRunsTheRest() throws Exception {
            String spinning = COUNTER.replace("value += n;", "while (n == 3) { Thread.onSpinWait(); } value += n;");
            Map<String, Object> result = judge("run", spinning, null);
            assertEquals("time_limit", result.get("status"));
            assertEquals("time_limit", test(result, "addsUp").get("status"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
        }

        @Test
        void reportsCompileErrorsWithTheirRealColumns() throws Exception {
            Map<String, Object> result = judge("run", "public class Counter { int value() { return x; } }", null);
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("Counter.java", error.get("file"));
            assertEquals(1L, error.get("line"));
            assertEquals(45L, error.get("column"));
        }

        @Test
        void reportsTestsInTheOrderTheyAreWritten() throws Exception {
            String test = COUNTER_TEST.replace("void addsUp()", "void zeroPlusZero() { assertEquals(0, new Counter().value()); }\n\n    @Test\n    void addsUp()");
            write("user/Counter.java", COUNTER);
            write("tests/CounterTest.java", test);
            Jobs.write(job.resolve("job.json"), Map.of("kind", "project", "mode", "run"));
            List<Object> labels = Jobs.maps(Judge.run(job).result().get("tests")).stream().map(t -> t.get("label")).toList();
            assertEquals(List.of("starts at zero", "zeroPlusZero", "addsUp"), labels);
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
            Map<String, Object> result = judge("submit", COUNTER, HIDDEN_TEST.replace("assertEquals(0,", "assertEquals(1,"));
            Map<String, Object> hidden = test(result, "ignoresZero");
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
