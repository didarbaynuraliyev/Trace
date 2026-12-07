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

class TypeScriptProjectJudgeTest {
    private static final String COUNTER = """
            export class Counter {
                private total = 0;

                add(n: number): void {
                    if (n < 0) {
                        throw new RangeError(`negative ${n}`);
                    }
                    this.total += n;
                }

                value(): number {
                    return this.total;
                }
            }
            """;
    private static final String COUNTER_TEST = """
            import { describe, it } from "node:test";
            import assert from "node:assert/strict";
            import { Counter } from "./counter";

            describe("Stage 1: counting", () => {
                it("starts at zero", () => {
                    assert.equal(new Counter().value(), 0);
                });

                it("adds up", () => {
                    const counter = new Counter();
                    counter.add(2);
                    counter.add(3);
                    console.log("sum", counter.value());
                    assert.equal(counter.value(), 5);
                });
            });
            """;
    private static final String HIDDEN_TEST = """
            import { it } from "node:test";
            import assert from "node:assert/strict";
            import { Counter } from "./counter";

            it("ignores zero", () => {
                const counter = new Counter();
                counter.add(0);
                assert.equal(counter.value(), 0);
            });
            """;

    @TempDir
    Path job;

    @BeforeAll
    static void needsTypeScript() {
        assumeTrue(TypeScriptToolchain.installed() && Tools.available("node", "--version"),
                "node and " + TypeScriptToolchain.COMPILER + " are only in the trace-runner-typescript image");
    }

    private Map<String, Object> judge(String mode, String counter, String hidden) throws Exception {
        write("user/counter.ts", counter);
        write("tests/counter.test.ts", COUNTER_TEST);
        if (hidden != null) write("hidden/counter-hidden.test.ts", hidden);
        return judge(mode);
    }

    private Map<String, Object> judge(String mode) throws Exception {
        Map<String, Object> spec = new LinkedHashMap<>();
        spec.put("kind", "project");
        spec.put("language", "typescript");
        spec.put("mode", mode);
        spec.put("timeLimitMs", 250);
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
            Map<String, Object> result = judge("run", COUNTER.replace("this.total += n;", "this.total = n;"), null);
            Map<String, Object> failed = test(result, "adds up");
            assertEquals("wrong_answer", result.get("status"));
            assertEquals("wrong_answer", failed.get("status"));
            assertTrue(String.valueOf(failed.get("error")).contains("3 !== 5"), String.valueOf(failed.get("error")));
            assertEquals("counter.test.ts", failed.get("errorFile"));
            assertEquals(15L, failed.get("errorLine"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
        }

        @Test
        void pointsAnExceptionAtTheEditableFile() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("n < 0", "n > 2"), null);
            Map<String, Object> failed = test(result, "adds up");
            assertEquals("runtime_error", failed.get("status"));
            assertEquals("RangeError: negative 3", failed.get("error"));
            assertEquals("counter.ts", failed.get("errorFile"));
            assertEquals(6L, failed.get("errorLine"));
        }

        @Test
        @Timeout(30)
        void stopsATestThatNeverGivesControlBackAndRunsTheRest() throws Exception {
            String spinning = COUNTER.replace("this.total += n;", "while (n === 3) {\n            this.total += 0;\n        }\n        this.total += n;");
            Map<String, Object> result = judge("submit", spinning, HIDDEN_TEST);
            assertEquals("time_limit", result.get("status"));
            assertEquals("time_limit", test(result, "adds up").get("status"));
            assertEquals("passed", test(result, "starts at zero").get("status"));
            assertEquals("passed", test(result, "ignores zero").get("status"));
        }

        @Test
        @Timeout(30)
        void stopsATestWhosePromiseNeverSettles() throws Exception {
            write("user/counter.ts", COUNTER);
            write("tests/counter.test.ts", COUNTER_TEST.replace("it(\"starts at zero\", () => {\n        assert.equal(new Counter().value(), 0);",
                    "it(\"starts at zero\", async () => {\n        await new Promise<void>(() => {});"));
            Map<String, Object> result = judge("run");
            assertEquals("time_limit", test(result, "starts at zero").get("status"));
            assertEquals("passed", test(result, "adds up").get("status"));
        }

        @Test
        void reportsTypeErrorsWithTheirPosition() throws Exception {
            Map<String, Object> result = judge("run", COUNTER.replace("value(): number {", "value(): string {"), null);
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("counter.ts", error.get("file"));
            assertEquals(12L, error.get("line"));
            assertEquals(9L, error.get("column"));
        }

        @Test
        void reportsAModuleThatFailsToLoadAsACompileError() throws Exception {
            Map<String, Object> result = judge("submit", COUNTER + "\nconst broken = (null as unknown as { size: number }).size;\n", HIDDEN_TEST);
            List<Map<String, Object>> errors = Jobs.maps(result.get("compileErrors"));
            assertEquals("compile_error", result.get("status"));
            assertEquals(1, errors.size());
            assertEquals("counter.ts", errors.get(0).get("file"));
            assertEquals(16L, errors.get(0).get("line"));
            assertEquals("TypeError: Cannot read properties of null (reading 'size')", errors.get(0).get("message"));
        }

        @Test
        void reportsTestsInTheOrderTheyAreWritten() throws Exception {
            write("user/counter.ts", COUNTER);
            write("tests/counter.test.ts", COUNTER_TEST.replace("    it(\"adds up\", () => {",
                    "    it(\"zero plus zero\", () => {\n        assert.equal(new Counter().value(), 0);\n    });\n\n    it(\"adds up\", () => {"));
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
            Map<String, Object> result = judge("submit", COUNTER, HIDDEN_TEST.replace("value(), 0)", "value(), 1)"));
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
