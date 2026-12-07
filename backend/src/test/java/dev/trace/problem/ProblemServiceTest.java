package dev.trace.problem;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

import com.zaxxer.hikari.HikariDataSource;
import dev.trace.TestHome;
import dev.trace.account.Account;
import dev.trace.account.CurrentAccount;
import dev.trace.common.BadRequestException;
import dev.trace.common.LanguageNotOfferedException;
import dev.trace.config.DataSourceConfig;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import dev.trace.content.ContentRepository;
import dev.trace.content.Language;
import dev.trace.problem.dto.ProblemDetailResponse;
import dev.trace.problem.dto.ProblemSummaryResponse;
import dev.trace.problem.dto.RoadmapResponse;
import dev.trace.progress.AttemptRepository;
import dev.trace.progress.ProgressRecord;
import dev.trace.progress.ProgressRepository;
import dev.trace.progress.ProgressService;
import dev.trace.progress.SubmissionOutcome;
import java.io.IOException;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import tools.jackson.databind.json.JsonMapper;

class ProblemServiceTest {
    private static final CurrentAccount SIGNED_IN = () -> Optional.of(new Account("user-1", "ana@example.com"));
    private static final SubmissionOutcome ACCEPTED = new SubmissionOutcome("accepted", 3, 3, 1.0);

    private HikariDataSource dataSource;
    private ProgressService progress;
    private ProblemService service;

    @BeforeEach
    void setUp() throws IOException {
        Path home = TestHome.withProblems();
        TraceProperties properties = new TraceProperties(home.toString(), new TraceProperties.Runner(
                RunnerMode.DOCKER, "trace-runner", Duration.ofSeconds(30), Duration.ofSeconds(45), 2, 20));
        dataSource = (HikariDataSource) new DataSourceConfig().dataSource(properties);
        new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(dataSource);
        JdbcClient jdbc = JdbcClient.create(dataSource);
        ContentRepository content = new ContentRepository(properties, JsonMapper.builder().build());
        progress = new ProgressService(new ProgressRepository(jdbc), new AttemptRepository(jdbc), content, SIGNED_IN,
                Clock.fixed(Instant.parse("2026-12-07T10:00:00Z"), ZoneOffset.UTC));
        service = new ProblemService(content, progress, new StarterCodeGenerator());
    }

    @AfterEach
    void tearDown() {
        dataSource.close();
    }

    private static List<ProblemSummaryResponse> problems(RoadmapResponse roadmap) {
        return roadmap.categories().stream().flatMap(c -> c.problems().stream()).toList();
    }

    @Nested
    class Roadmap {
        @Test
        void listsTheLanguagesEachProblemOffers() {
            assertThat(problems(service.roadmap("java")))
                    .extracting(ProblemSummaryResponse::slug, ProblemSummaryResponse::languages)
                    .containsExactly(
                            tuple("two-sum", List.of("java", "python")),
                            tuple("reverse-list", List.of("java")),
                            tuple("pool", List.of("java", "python")),
                            tuple("coming-soon", List.of()));
        }

        @Test
        void marksWhichProblemsTheRequestedLanguageOffers() {
            RoadmapResponse roadmap = service.roadmap("python");

            assertThat(roadmap.language()).isEqualTo("python");
            assertThat(roadmap.languages()).containsExactly("java", "python");
            assertThat(problems(roadmap)).extracting(ProblemSummaryResponse::availableInLanguage)
                    .containsExactly(true, false, true, false);
            assertThat(problems(roadmap)).extracting(ProblemSummaryResponse::available)
                    .containsExactly(true, true, true, false);
        }

        @Test
        void showsProgressForTheRequestedLanguageOnly() {
            progress.recordSubmission("two-sum", Language.PYTHON, "class Solution: pass", ACCEPTED);

            assertThat(problems(service.roadmap("python")).get(0).status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(problems(service.roadmap("java")).get(0).status()).isEqualTo(ProgressRecord.NEW);
            assertThat(service.roadmap("python").stats().solved()).isEqualTo(1);
            assertThat(service.roadmap("java").stats().solved()).isZero();
        }

        @Test
        void countsTheProblemsReadyInTheRequestedLanguage() {
            assertThat(service.roadmap("java").stats().available()).isEqualTo(3);
            assertThat(service.roadmap("python").stats().available()).isEqualTo(2);
            assertThat(service.roadmap("python").stats().total()).isEqualTo(4);
        }

        @Test
        void meansJavaWhenNoLanguageIsGiven() {
            assertThat(service.roadmap(null).language()).isEqualTo("java");
        }

        @Test
        void refusesAnUnknownLanguage() {
            assertThatThrownBy(() -> service.roadmap("cobol")).isInstanceOf(BadRequestException.class);
        }
    }

    @Nested
    class Detail {
        @Test
        void servesTheStarterAndReferenceInTheRequestedLanguage() {
            ProblemDetailResponse detail = service.detail("two-sum", "python");

            assertThat(detail.language()).isEqualTo("python");
            assertThat(detail.languages()).containsExactly("java", "python");
            assertThat(detail.starterCode()).startsWith("class Solution:\n    def two_sum(self, nums: list[int], target: int)");
            assertThat(detail.solution().code()).isEqualTo(TestHome.TWO_SUM_PYTHON);
        }

        @Test
        void showsTheParameterTypesOfTheRequestedLanguageUnderTheInputNames() {
            ProblemDetailResponse.Signature signature = service.detail("two-sum", "python").signature();

            assertThat(signature.method()).isEqualTo("two_sum");
            assertThat(signature.params()).extracting(ProblemDetailResponse.Param::name, ProblemDetailResponse.Param::type)
                    .containsExactly(tuple("nums", "list[int]"), tuple("target", "int"));
            assertThat(signature.returns()).isEqualTo("list[int]");
        }

        @Test
        void leavesAnApproachEmptyWhenItIsNotWrittenInThatLanguage() {
            assertThat(service.detail("two-sum", "python").solution().approaches()).singleElement()
                    .satisfies(a -> assertThat(a.code()).isEmpty());
            assertThat(service.detail("two-sum", "java").solution().approaches()).singleElement()
                    .satisfies(a -> assertThat(a.code()).contains("every pair"));
        }

        @Test
        void refusesALanguageTheProblemDoesNotOffer() {
            assertThatThrownBy(() -> service.detail("reverse-list", "python"))
                    .isInstanceOf(LanguageNotOfferedException.class)
                    .hasMessage("This problem is not available in Python yet.");
        }

        @Test
        void readsProjectFilesFromTheLanguagesFolder() {
            ProblemDetailResponse detail = service.detail("pool", "python");

            assertThat(detail.files()).extracting(ProblemDetailResponse.SourceFileView::name, ProblemDetailResponse.SourceFileView::editable)
                    .containsExactly(tuple("pool.py", true), tuple("test_pool.py", false));
            assertThat(detail.solution().files()).extracting(ProblemDetailResponse.SourceFileView::name).containsExactly("pool.py");
            assertThat(detail.starterCode()).isEmpty();
        }

        @Test
        void showsTheLanguagesOwnStatementWhenItHasOneAndTheSharedOneOtherwise() {
            assertThat(service.detail("pool", "python").statement()).isEqualTo("Write pool.py with a lock.");
            assertThat(service.detail("pool", "java").statement()).isEqualTo("Write Pool.java with synchronized methods.");
            assertThat(service.detail("two-sum", "python").statement()).isEqualTo("Find two numbers.");
        }

        @Test
        void keepsJavaAsItWasWhenNoLanguageIsGiven() {
            ProblemDetailResponse detail = service.detail("two-sum", null);

            assertThat(detail.language()).isEqualTo("java");
            assertThat(detail.starterCode()).startsWith("class Solution {\n    public int[] twoSum(int[] nums, int target)");
            assertThat(detail.solution().code()).isEqualTo(TestHome.TWO_SUM_JAVA);
            assertThat(detail.signature().params()).extracting(ProblemDetailResponse.Param::type).containsExactly("int[]", "int");
            assertThat(service.detail("pool", null).files()).extracting(ProblemDetailResponse.SourceFileView::name)
                    .containsExactly("Pool.java", "PoolTest.java");
        }
    }
}
