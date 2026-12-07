package dev.trace.judge;

import static org.assertj.core.api.Assertions.assertThat;

import dev.trace.TestHome;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import dev.trace.content.ContentRepository;
import dev.trace.content.Language;
import dev.trace.content.ProblemContent;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class JobWorkspaceTest {
    private final ObjectMapper mapper = JsonMapper.builder().build();
    private final TraceProperties properties = TestHome.properties(TestHome.withProblems(), RunnerMode.DOCKER);
    private final ContentRepository content = new ContentRepository(properties, mapper);
    private final JobWorkspace workspace = new JobWorkspace(properties, mapper);

    private static List<String> names(Path folder) throws IOException {
        if (!Files.isDirectory(folder)) return List.of();
        try (Stream<Path> files = Files.list(folder)) {
            return files.map(f -> f.getFileName().toString()).sorted().toList();
        }
    }

    @Nested
    class Create {
        @Test
        void writesTheUsersCodeUnderTheLanguagesFileName() throws IOException {
            ProblemContent problem = content.load("two-sum", Language.PYTHON);

            Path job = workspace.create(problem, "class Solution: pass", Map.of("language", "python"));

            assertThat(names(job.resolve("user"))).containsExactly("solution.py");
            assertThat(job.resolve("user/solution.py")).hasContent("class Solution: pass");
            assertThat(job.resolve("job.json")).content().contains("\"language\":\"python\"");
        }

        @Test
        void keepsTheJavaReferenceAsTheOracleForEveryLanguage() throws IOException {
            Path job = workspace.create(content.load("two-sum", Language.PYTHON), "x", Map.of());

            assertThat(names(job.resolve("ref"))).containsExactly("Generator.java", "Solution.java");
            assertThat(job.resolve("ref/Solution.java")).hasContent(TestHome.TWO_SUM_JAVA);
        }

        @Test
        void keepsJavaWhereItWas() throws IOException {
            Path job = workspace.create(content.load("two-sum", Language.JAVA), "class Solution {}", Map.of());

            assertThat(names(job.resolve("user"))).containsExactly("Solution.java");
        }
    }

    @Nested
    class CreateProject {
        @Test
        void takesTheTestsFromTheLanguagesFolder() throws IOException {
            ProblemContent problem = content.load("pool", Language.PYTHON);

            Path job = workspace.createProject(problem, Map.of("pool.py", "class Pool: pass"), Map.of(), true);

            assertThat(names(job.resolve("user"))).containsExactly("pool.py");
            assertThat(names(job.resolve("tests"))).containsExactly("test_pool.py");
            assertThat(names(job.resolve("hidden"))).containsExactly("test_pool_hidden.py");
        }

        @Test
        void leavesHiddenTestsOutOfARun() throws IOException {
            Path job = workspace.createProject(content.load("pool", Language.PYTHON), Map.of("pool.py", "x"), Map.of(), false);

            assertThat(names(job.resolve("hidden"))).isEmpty();
        }

        @Test
        void keepsJavaProjectsAsTheyWere() throws IOException {
            Path job = workspace.createProject(content.load("pool", Language.JAVA), Map.of("Pool.java", "x"), Map.of(), true);

            assertThat(names(job.resolve("user"))).containsExactly("Pool.java");
            assertThat(names(job.resolve("tests"))).containsExactly("PoolTest.java");
            assertThat(names(job.resolve("hidden"))).containsExactly("PoolHiddenTest.java");
        }
    }
}
