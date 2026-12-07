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

class CSharpProjectJudgeTest {
    private static final String COUNTER = """
            public class Counter
            {
                private int value;

                public void Add(int n)
                {
                    if (n < 0) throw new ArgumentException($"negative {n}");
                    value += n;
                }

                public int Value() => value;
            }
            """;
    private static final String COUNTER_TEST = """
            using System.ComponentModel;
            using Xunit;

            [DisplayName("Stage 1: counting")]
            public class CounterTests
            {
                [Fact(DisplayName = "starts at zero")]
                public void StartsAtZero()
                {
                    Assert.Equal(0, new Counter().Value());
                }

                [Fact]
                public void AddsUp()
                {
                    var counter = new Counter();
                    counter.Add(2);
                    counter.Add(3);
                    Console.WriteLine("sum " + counter.Value());
                    Assert.Equal(5, counter.Value());
                }
            }
            """;
    private static final String HIDDEN_TEST = """
            using Xunit;

            public class CounterSubmitTests
            {
                [Fact]
                public void IgnoresZero()
                {
                    var counter = new Counter();
                    counter.Add(0);
                    Assert.Equal(0, counter.Value());
                }
            }
            """;

    @TempDir
    Path job;

    @BeforeAll
    static void needsTheCSharpHarness() {
        assumeTrue(CSharpToolchain.installed() && Tools.available("dotnet", "--list-runtimes"), "the C# harness is not installed");
    }

    private Map<String, Object> judge(String mode, String counter, String hidden) throws Exception {
        write("user/Counter.cs", counter);
        write("tests/CounterTests.cs", COUNTER_TEST);
        if (hidden != null) write("hidden/CounterSubmitTests.cs", hidden);
        return judge(mode);
    }

    private Map<String, Object> judge(String mode) throws Exception {
        Map<String, Object> spec = new LinkedHashMap<>();
        spec.put("kind", "project");
        spec.put("language", "csharp");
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
            Map<String, Object> result = judge("run", COUNTER.replace("value += n;", "value = n;"), null);
            Map<String, Object> failed = test(result, "adds up");
            assertEquals("wrong_answer", result.get("status"));
            assertEquals("wrong_answer", failed.get("status"));
            assertTrue(String.valueOf(failed.get("error")).startsWith("Assert.Equal() Failure"), String.valueOf(failed.get("error")));
            assertEquals("CounterTests.cs", failed.get("errorFile"));
            assertEquals(20L, failed.get("errorLine"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
        }

        @Test
        void pointsAnExceptionAtTheEditableFile() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("n < 0", "n > 2"), null);
            Map<String, Object> failed = test(result, "adds up");
            assertEquals("runtime_error", failed.get("status"));
            assertEquals("System.ArgumentException: negative 3", failed.get("error"));
            assertEquals("Counter.cs", failed.get("errorFile"));
            assertEquals(7L, failed.get("errorLine"));
        }

        @Test
        @Timeout(30)
        void stopsASlowTestAndRunsTheRest() throws Exception {
            String spinning = COUNTER.replace("value += n;", "while (n == 3) { }\n        value += n;");
            Map<String, Object> result = judge("run", spinning, null);
            assertEquals("time_limit", result.get("status"));
            assertEquals("time_limit", test(result, "adds up").get("status"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
        }

        @Test
        void reportsCompileErrorsWithTheirPosition() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("value += n;", "value += n"), null);
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("Counter.cs", error.get("file"));
            assertEquals(8L, error.get("line"));
        }

        @Test
        void reportsTestsInTheOrderTheyAreWritten() throws Exception {
            write("user/Counter.cs", COUNTER);
            write("tests/CounterTests.cs", COUNTER_TEST.replace("    [Fact]\n    public void AddsUp()",
                    "    [Fact]\n    public void ZeroPlusZero() => Assert.Equal(0, new Counter().Value());\n\n    [Fact]\n    public void AddsUp()"));
            List<Object> labels = Jobs.maps(judge("run").get("tests")).stream().map(t -> t.get("label")).toList();
            assertEquals(List.of("starts at zero", "zero plus zero", "adds up"), labels);
        }

        @Test
        void runsEachTheoryRowAsItsOwnTest() throws Exception {
            write("user/Counter.cs", COUNTER);
            write("tests/CounterTests.cs", """
                    using Xunit;

                    public class CounterTests
                    {
                        [Theory]
                        [InlineData(1, 2)]
                        [InlineData(4, 4)]
                        public void AddsTwoNumbers(int a, int b)
                        {
                            var counter = new Counter();
                            counter.Add(a);
                            counter.Add(b);
                            Assert.Equal(a + b, counter.Value());
                        }
                    }
                    """);
            Map<String, Object> result = judge("run");
            assertEquals("accepted", result.get("status"));
            assertEquals(List.of("adds two numbers (a: 1, b: 2)", "adds two numbers (a: 4, b: 4)"),
                    Jobs.maps(result.get("tests")).stream().map(t -> t.get("label")).toList());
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
            Map<String, Object> result = judge("submit", COUNTER, HIDDEN_TEST.replace("Assert.Equal(0, counter.Value());", "Assert.Equal(1, counter.Value());"));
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
