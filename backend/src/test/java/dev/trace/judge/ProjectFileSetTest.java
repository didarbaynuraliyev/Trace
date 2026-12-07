package dev.trace.judge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.trace.common.BadRequestException;
import dev.trace.content.Language;
import dev.trace.content.ProblemContent;
import dev.trace.content.ProjectContent;
import dev.trace.content.SourceFile;
import dev.trace.content.TestsFile;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class ProjectFileSetTest {
    private final ProjectFileSet files = new ProjectFileSet(JsonMapper.builder().build());

    private static ProblemContent problem() {
        ProjectContent project = new ProjectContent(
                List.of(new SourceFile("Pool.java", ""), new SourceFile("Backend.java", "")), List.of(), List.of());
        return new ProblemContent(1, null, null, null, new TestsFile(List.of(), List.of()), "", "", List.of(), "",
                List.of(), Path.of("."), project, Language.JAVA, List.of(Language.JAVA));
    }

    @Nested
    class Validated {
        @Test
        void keepsTheStarterOrder() {
            Map<String, String> valid = files.validated(problem(), Map.of("Backend.java", "class Backend {}", "Pool.java", "class Pool {}"));

            assertThat(valid.keySet()).containsExactly("Pool.java", "Backend.java");
        }

        @Test
        void rejectsAMissingFile() {
            assertThatThrownBy(() -> files.validated(problem(), Map.of("Pool.java", "class Pool {}")))
                    .isInstanceOf(BadRequestException.class).hasMessageContaining("Pool.java, Backend.java");
        }

        @Test
        void rejectsAFileThatIsNotPartOfTheExercise() {
            Map<String, String> sent = Map.of("Pool.java", "", "Backend.java", "", "PoolTest.java", "class PoolTest {}");

            assertThatThrownBy(() -> files.validated(problem(), sent)).isInstanceOf(BadRequestException.class);
        }

        @Test
        void rejectsCodeOverTheLimit() {
            Map<String, String> sent = Map.of("Pool.java", "x".repeat(ProjectFileSet.MAX_TOTAL_LENGTH), "Backend.java", "y");

            assertThatThrownBy(() -> files.validated(problem(), sent)).hasMessage("The code is too long");
        }

        @Test
        void rejectsBlankFiles() {
            assertThatThrownBy(() -> files.validated(problem(), Map.of("Pool.java", " ", "Backend.java", "")))
                    .hasMessage("Write some code first");
        }
    }

    @Nested
    class AsCode {
        @Test
        void storesTheFilesAsOneJsonObject() {
            Map<String, String> valid = files.validated(problem(), Map.of("Pool.java", "a", "Backend.java", "b"));

            assertThat(files.asCode(valid)).isEqualTo("{\"Pool.java\":\"a\",\"Backend.java\":\"b\"}");
        }
    }
}
