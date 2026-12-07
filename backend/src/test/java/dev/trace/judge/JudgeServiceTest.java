package dev.trace.judge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.zaxxer.hikari.HikariDataSource;
import dev.trace.TestHome;
import dev.trace.account.Account;
import dev.trace.account.CurrentAccount;
import dev.trace.common.BadRequestException;
import dev.trace.common.LanguageNotOfferedException;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import dev.trace.content.ContentRepository;
import dev.trace.content.Language;
import dev.trace.judge.dto.RunRequest;
import dev.trace.judge.dto.SubmitRequest;
import dev.trace.judge.dto.TraceRequest;
import dev.trace.progress.AttemptRepository;
import dev.trace.progress.ProgressRepository;
import dev.trace.progress.ProgressService;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class JudgeServiceTest {
    private static final String ACCEPTED = "{\"status\":\"accepted\",\"passed\":1,\"total\":1,\"tests\":[]}";
    private static final String PYTHON_CODE = "class Solution:\n    def two_sum(self, nums, target):\n        return [0, 1]\n";
    private static final CurrentAccount SIGNED_IN = () -> Optional.of(new Account("user-1", "ana@example.com"));

    private final ObjectMapper mapper = JsonMapper.builder().build();
    private TraceProperties properties;
    private HikariDataSource dataSource;
    private RecordingSandbox sandbox;
    private ProgressService progress;
    private JudgeService service;

    private static final class RecordingSandbox extends DockerRunnerClient {
        private Language language;
        private Map<String, List<String>> folders;
        private String job;

        RecordingSandbox(TraceProperties properties) {
            super(properties);
        }

        @Override
        public boolean isAvailable(Language language) {
            return true;
        }

        @Override
        public String execute(String command, Path job, Duration timeout, Language language) {
            this.language = language;
            this.folders = Map.of("user", names(job.resolve("user")), "ref", names(job.resolve("ref")),
                    "tests", names(job.resolve("tests")), "hidden", names(job.resolve("hidden")));
            try {
                this.job = Files.readString(job.resolve("job.json"));
                Files.writeString(job.resolve("result.json"), ACCEPTED);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            return "";
        }

        private static List<String> names(Path folder) {
            if (!Files.isDirectory(folder)) return List.of();
            try (Stream<Path> files = Files.list(folder)) {
                return files.map(f -> f.getFileName().toString()).sorted().toList();
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
    }

    @BeforeEach
    void setUp() {
        properties = TestHome.properties(TestHome.withProblems(), RunnerMode.DOCKER);
        dataSource = TestHome.database(properties);
        JdbcClient jdbc = JdbcClient.create(dataSource);
        ContentRepository content = new ContentRepository(properties, mapper);
        sandbox = new RecordingSandbox(properties);
        progress = new ProgressService(new ProgressRepository(jdbc), new AttemptRepository(jdbc), content, SIGNED_IN,
                Clock.systemUTC());
        JobExecutor executor = new JobExecutor(properties, new LocalRunnerClient(properties), sandbox);
        service = new JudgeService(content, new JobSpecFactory(), new JobWorkspace(properties, mapper), executor, progress,
                properties, new ProjectFileSet(mapper));
    }

    @AfterEach
    void tearDown() {
        dataSource.close();
    }

    @Nested
    class Run {
        @Test
        void judgesTheCodeInTheRequestedLanguage() {
            service.run("two-sum", new RunRequest(PYTHON_CODE, List.of(), null, "python"));

            assertThat(sandbox.language).isEqualTo(Language.PYTHON);
            assertThat(sandbox.folders.get("user")).containsExactly("solution.py");
            assertThat(sandbox.folders.get("ref")).contains("Solution.java");
            assertThat(sandbox.job).contains("\"language\":\"python\"");
        }

        @Test
        void savesTheCodeUnderItsLanguage() {
            service.run("two-sum", new RunRequest(PYTHON_CODE, List.of(), null, "python"));

            assertThat(progress.get("two-sum", "python").code()).isEqualTo(PYTHON_CODE);
            assertThat(progress.get("two-sum", "java").code()).isNull();
        }

        @Test
        void judgesJavaWhenNoLanguageIsGiven() {
            service.run("two-sum", new RunRequest("class Solution {}", List.of(), null, null));

            assertThat(sandbox.language).isEqualTo(Language.JAVA);
            assertThat(sandbox.folders.get("user")).containsExactly("Solution.java");
        }

        @Test
        void refusesALanguageTheProblemDoesNotOffer() {
            assertThatThrownBy(() -> service.run("reverse-list", new RunRequest(PYTHON_CODE, List.of(), null, "python")))
                    .isInstanceOf(LanguageNotOfferedException.class);
            assertThat(sandbox.language).isNull();
        }
    }

    @Nested
    class Submit {
        @Test
        void judgesAProjectWithTheLanguagesOwnFiles() {
            service.submit("pool", new SubmitRequest(null, Map.of("pool.py", "class Pool: pass"), "python"));

            assertThat(sandbox.language).isEqualTo(Language.PYTHON);
            assertThat(sandbox.folders.get("user")).containsExactly("pool.py");
            assertThat(sandbox.folders.get("tests")).containsExactly("test_pool.py");
            assertThat(sandbox.folders.get("hidden")).containsExactly("test_pool_hidden.py");
            assertThat(sandbox.job).contains("\"language\":\"python\"");
        }

        @Test
        void refusesFilesFromAnotherLanguage() {
            assertThatThrownBy(() -> service.submit("pool", new SubmitRequest(null, Map.of("Pool.java", "class Pool {}"), "python")))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Send exactly these files: pool.py");
        }

        @Test
        void recordsTheAttemptInItsLanguage() {
            service.submit("two-sum", new SubmitRequest(PYTHON_CODE, null, "python"));

            assertThat(progress.attempts("two-sum", "python")).singleElement()
                    .satisfies(a -> assertThat(a.language()).isEqualTo("python"));
            assertThat(progress.attempts("two-sum", "java")).isEmpty();
        }
    }

    @Nested
    class Trace {
        @Test
        void stepsThroughJavaOnly() {
            TraceRequest request = new TraceRequest(PYTHON_CODE, mapper.createObjectNode(), "python");

            assertThatThrownBy(() -> service.trace("two-sum", request))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage(JudgeService.TRACE_JAVA_ONLY);
            assertThat(sandbox.language).isNull();
        }
    }

    @Nested
    class SystemInfo {
        @Test
        void listsTheLanguagesTheRunnerCanRun() {
            assertThat(service.systemInfo().languages()).containsExactly("java", "python", "csharp", "typescript");
            assertThat(service.systemInfo().javaVersion()).isNotBlank();
        }
    }
}
