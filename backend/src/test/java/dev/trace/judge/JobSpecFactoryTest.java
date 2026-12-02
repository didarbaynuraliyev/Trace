package dev.trace.judge;

import static org.assertj.core.api.Assertions.assertThat;

import dev.trace.content.ProblemContent;
import dev.trace.content.ProblemMeta;
import dev.trace.content.TestsFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class JobSpecFactoryTest {
    private final ObjectMapper mapper = JsonMapper.builder().build();
    private final JobSpecFactory factory = new JobSpecFactory();

    private ProblemContent problem() {
        ProblemMeta.Signature signature = new ProblemMeta.Signature("twoSum", List.of(), "int[]");
        ProblemMeta meta = new ProblemMeta(null, null, signature, null, null, "unordered", null, null, null, null,
                "nums", null, null, null, null, null, null, null, null);
        TestsFile tests = new TestsFile(
                List.of(new TestsFile.TestCase(json("{\"nums\":[1,2]}"), json("[0,1]"), "why")),
                List.of(new TestsFile.TestCase(json("{\"nums\":[3]}"), null, null)));
        return new ProblemContent(1, null, null, meta, tests, "", "", List.of(), "", List.of(), Path.of("."), null);
    }

    private JsonNode json(String text) {
        return mapper.readTree(text);
    }

    @Nested
    class Judge {
        @Test
        void fillsDefaultsForMissingMetaFields() {
            Map<String, Object> spec = factory.judge(problem(), "run", List.of());

            assertThat(spec).containsEntry("kind", "function").containsEntry("compare", "unordered")
                    .containsEntry("timeLimitMs", 2000L).containsEntry("mode", "run");
            assertThat(spec.get("supportClasses")).isEqualTo(List.of());
        }

        @Test
        void passesOptionalJudgeSettingsOnlyWhenPresent() {
            Map<String, Object> spec = factory.judge(problem(), "run", List.of());

            assertThat(spec).containsEntry("inPlace", "nums").doesNotContainKeys("design", "cycle", "nodeRefs", "output");
        }
    }

    @Nested
    class Project {
        @Test
        void sendsOnlyTheKindModeAndTimeLimit() {
            Map<String, Object> spec = factory.project(problem(), "submit");

            assertThat(spec).containsOnlyKeys("kind", "mode", "timeLimitMs")
                    .containsEntry("kind", "project").containsEntry("mode", "submit").containsEntry("timeLimitMs", 2000L);
        }
    }

    @Nested
    class Examples {
        @Test
        void labelsExamplesAndKeepsExpectedOutput() {
            List<Map<String, Object>> tests = factory.examples(problem());

            assertThat(tests).hasSize(1);
            assertThat(tests.get(0)).containsEntry("label", "Example 1").containsEntry("hidden", false).containsKey("expected");
        }
    }

    @Nested
    class Hidden {
        @Test
        void omitsExpectedWhenTheReferenceMustComputeIt() {
            List<Map<String, Object>> tests = factory.hidden(problem());

            assertThat(tests.get(0)).containsEntry("label", "Hidden test 1").containsEntry("hidden", true).doesNotContainKey("expected");
        }
    }

    @Nested
    class Custom {
        @Test
        void numbersCustomInputs() {
            List<Map<String, Object>> tests = factory.custom(List.of(json("{}"), json("{}")));

            assertThat(tests).extracting(t -> t.get("label")).containsExactly("Custom 1", "Custom 2");
        }
    }
}
