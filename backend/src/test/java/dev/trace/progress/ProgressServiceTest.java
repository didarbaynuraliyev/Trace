package dev.trace.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.zaxxer.hikari.HikariDataSource;
import dev.trace.TestHome;
import dev.trace.account.Account;
import dev.trace.account.CurrentAccount;
import dev.trace.common.BadRequestException;
import dev.trace.common.LanguageNotOfferedException;
import dev.trace.common.SignInRequiredException;
import dev.trace.config.DataSourceConfig;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import dev.trace.content.ContentRepository;
import dev.trace.content.Language;
import dev.trace.progress.dto.ProgressResponse;
import dev.trace.progress.dto.ProgressUpdateRequest;
import java.io.IOException;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import tools.jackson.databind.json.JsonMapper;

class ProgressServiceTest {
    private static final Instant NOW = Instant.parse("2026-10-28T10:00:00Z");
    private static final String FIRST_SOLVE = "2026-10-28T10:00Z";
    private static final String SLUG = "two-sum";
    private static final String JAVA = "java";
    private static final String PYTHON = "python";
    private static final CurrentAccount SIGNED_IN = () -> Optional.of(new Account("user-1", "ana@example.com"));
    private static final CurrentAccount OTHER = () -> Optional.of(new Account("user-2", "ben@example.com"));
    private static final CurrentAccount SIGNED_OUT = Optional::empty;
    private static final SubmissionOutcome ACCEPTED = new SubmissionOutcome("accepted", 5, 5, 1.0);
    private static final SubmissionOutcome WRONG = new SubmissionOutcome("wrong_answer", 3, 5, 1.0);

    private HikariDataSource dataSource;
    private JdbcClient jdbc;
    private ContentRepository content;
    private ProgressService service;
    private ProgressService signedOut;

    @BeforeEach
    void setUp() throws IOException {
        Path home = TestHome.withProblems();
        TraceProperties properties = new TraceProperties(home.toString(), new TraceProperties.Runner(
                RunnerMode.DOCKER, "trace-runner", Duration.ofSeconds(30), Duration.ofSeconds(45), 2, 20));
        dataSource = (HikariDataSource) new DataSourceConfig().dataSource(properties);
        new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(dataSource);
        jdbc = JdbcClient.create(dataSource);
        content = new ContentRepository(properties, JsonMapper.builder().build());
        service = serviceFor(SIGNED_IN, NOW);
        signedOut = serviceFor(SIGNED_OUT, NOW);
    }

    @AfterEach
    void tearDown() {
        dataSource.close();
    }

    private ProgressService serviceFor(CurrentAccount account, Instant now) {
        return new ProgressService(new ProgressRepository(jdbc), new AttemptRepository(jdbc), content, account,
                Clock.fixed(now, ZoneOffset.UTC));
    }

    private int rows(String table) {
        return jdbc.sql("SELECT COUNT(*) FROM " + table).query(Integer.class).single();
    }

    private static ProgressUpdateRequest code(String code) {
        return new ProgressUpdateRequest(code, null, null, null, null);
    }

    private static ProgressUpdateRequest seconds(int seconds) {
        return new ProgressUpdateRequest(null, null, null, null, seconds);
    }

    private static void runTogether(List<Callable<Object>> work) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            for (Future<Object> done : pool.invokeAll(work)) done.get();
        } finally {
            pool.shutdownNow();
        }
    }

    @Nested
    class Get {
        @Test
        void readsTheSignedInAccountsProgress() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest(null, "mine", null, null, null));

            assertThat(service.get(SLUG, JAVA).notes()).isEqualTo("mine");
        }

        @Test
        void showsEmptyProgressWhenSignedOut() {
            ProgressResponse r = signedOut.get(SLUG, JAVA);

            assertThat(r.status()).isEqualTo(ProgressRecord.NEW);
            assertThat(rows("progress")).isZero();
        }

        @Test
        void keepsEachLanguageApart() {
            service.update(SLUG, PYTHON, new ProgressUpdateRequest("class Solution: pass", "python notes", null, null, null));

            assertThat(service.get(SLUG, PYTHON).notes()).isEqualTo("python notes");
            assertThat(service.get(SLUG, PYTHON).language()).isEqualTo(PYTHON);
            assertThat(service.get(SLUG, JAVA).notes()).isNull();
            assertThat(service.get(SLUG, JAVA).code()).isNull();
        }

        @Test
        void meansJavaWhenNoLanguageIsGiven() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest(null, "mine", null, null, null));

            assertThat(service.get(SLUG, null).notes()).isEqualTo("mine");
            assertThat(service.get(SLUG, null).language()).isEqualTo(JAVA);
        }

        @Test
        void refusesALanguageTheProblemDoesNotOffer() {
            assertThatThrownBy(() -> service.get("reverse-list", PYTHON)).isInstanceOf(LanguageNotOfferedException.class);
            assertThatThrownBy(() -> signedOut.get("reverse-list", PYTHON)).isInstanceOf(LanguageNotOfferedException.class);
        }

        @Test
        void refusesAnUnknownLanguage() {
            assertThatThrownBy(() -> service.get(SLUG, "cobol")).isInstanceOf(BadRequestException.class);
        }

        @Test
        void stillReadsJavaProgressForAnyWellFormedProblemId() {
            assertThat(service.get("not-written-yet", JAVA).status()).isEqualTo(ProgressRecord.NEW);
        }
    }

    @Nested
    class All {
        @Test
        void readsOnlyTheSignedInAccountsProgress() {
            service.update(SLUG, JAVA, code("mine"));
            serviceFor(OTHER, NOW).update("3sum", JAVA, code("theirs"));

            assertThat(service.all(Language.JAVA)).containsOnlyKeys(SLUG);
        }

        @Test
        void isEmptyWhenSignedOut() {
            service.update(SLUG, JAVA, code("mine"));

            assertThat(signedOut.all(Language.JAVA)).isEmpty();
        }

        @Test
        void readsOnlyTheRequestedLanguage() {
            service.update(SLUG, PYTHON, code("python"));
            service.update("pool", JAVA, code("java"));

            assertThat(service.all(Language.PYTHON)).containsOnlyKeys(SLUG);
            assertThat(service.all(Language.JAVA)).containsOnlyKeys("pool");
        }
    }

    @Nested
    class Attempts {
        @Test
        void readsOnlyTheSignedInAccountsAttempts() {
            service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            assertThat(service.attempts(SLUG, JAVA)).hasSize(1);
            assertThat(serviceFor(OTHER, NOW).attempts(SLUG, JAVA)).isEmpty();
        }

        @Test
        void isEmptyWhenSignedOut() {
            service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            assertThat(signedOut.attempts(SLUG, JAVA)).isEmpty();
        }

        @Test
        void listsOnlyTheRequestedLanguagesAttemptsAndSaysWhichLanguage() {
            service.recordSubmission(SLUG, Language.PYTHON, "class Solution: pass", WRONG);
            service.recordSubmission(SLUG, Language.JAVA, "class Solution {}", ACCEPTED);

            assertThat(service.attempts(SLUG, PYTHON)).singleElement().satisfies(a -> {
                assertThat(a.language()).isEqualTo(PYTHON);
                assertThat(a.code()).isEqualTo("class Solution: pass");
            });
            assertThat(service.attempts(SLUG, JAVA)).singleElement().satisfies(a -> assertThat(a.language()).isEqualTo(JAVA));
        }
    }

    @Nested
    class Update {
        @Test
        void neverLowersHintsAndAccumulatesTime() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest(null, null, 2, null, 30));

            ProgressResponse r = service.update(SLUG, JAVA, new ProgressUpdateRequest(null, "note", 1, null, 45));

            assertThat(r.hintsRevealed()).isEqualTo(2);
            assertThat(r.timeSpentSec()).isEqualTo(75);
            assertThat(r.notes()).isEqualTo("note");
        }

        @Test
        void keepsWhatItWasNotGiven() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest("code", "note", null, true, null));

            ProgressResponse r = service.update(SLUG, JAVA, seconds(5));

            assertThat(r.code()).isEqualTo("code");
            assertThat(r.notes()).isEqualTo("note");
            assertThat(r.solutionViewed()).isTrue();
        }

        @Test
        void capsTimeAddedInOneUpdate() {
            assertThat(service.update(SLUG, JAVA, seconds(99_999)).timeSpentSec()).isEqualTo(600);
        }

        @Test
        void neverStoresNegativeCounts() {
            ProgressResponse r = service.update(SLUG, JAVA, new ProgressUpdateRequest(null, null, -3, null, -50));

            assertThat(r.hintsRevealed()).isZero();
            assertThat(r.timeSpentSec()).isZero();
        }

        @Test
        void savesUnderTheSignedInAccount() {
            service.update(SLUG, JAVA, code("mine"));

            assertThat(serviceFor(OTHER, NOW).get(SLUG, JAVA).code()).isNull();
        }

        @Test
        void neverUndoesASolve() {
            service.recordSubmission(SLUG, Language.JAVA, "solved code", ACCEPTED);

            ProgressResponse r = service.update(SLUG, JAVA, code("older code"));

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.firstSolvedAt()).isEqualTo(FIRST_SOLVE);
            assertThat(r.solvedClean()).isTrue();
        }

        @Test
        void losesNothingWhenSavesRaceASubmit() throws Exception {
            List<Callable<Object>> work = new ArrayList<>();
            for (int i = 0; i < 200; i++) work.add(() -> service.update(SLUG, JAVA, new ProgressUpdateRequest("typing", null, 0, null, 1)));
            work.add(100, () -> service.recordSubmission(SLUG, Language.JAVA, "solved code", ACCEPTED));

            runTogether(work);

            ProgressResponse r = service.get(SLUG, JAVA);
            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.firstSolvedAt()).isEqualTo(FIRST_SOLVE);
            assertThat(r.solvedClean()).isTrue();
            assertThat(r.timeSpentSec()).isEqualTo(200);
        }

        @Test
        void needsSignInToSave() {
            assertThatThrownBy(() -> signedOut.update(SLUG, JAVA, code("code"))).isInstanceOf(SignInRequiredException.class);
            assertThat(rows("progress")).isZero();
        }

        @Test
        void rejectsMalformedSlug() {
            assertThatThrownBy(() -> service.update("../etc", JAVA, seconds(1))).isInstanceOf(BadRequestException.class);
        }

        @Test
        void refusesToSaveALanguageTheProblemDoesNotOffer() {
            assertThatThrownBy(() -> service.update("reverse-list", PYTHON, code("def x(): pass")))
                    .isInstanceOf(LanguageNotOfferedException.class);
            assertThat(rows("progress")).isZero();
        }

        @Test
        void keepsHintsAndTimeForEachLanguage() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest(null, null, 2, true, 30));

            ProgressResponse python = service.update(SLUG, PYTHON, seconds(5));

            assertThat(python.hintsRevealed()).isZero();
            assertThat(python.solutionViewed()).isFalse();
            assertThat(python.timeSpentSec()).isEqualTo(5);
        }
    }

    @Nested
    class RecordSubmission {
        @Test
        void firstAcceptedWithoutHelpCountsAsClean() {
            ProgressResponse r = service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.solvedClean()).isTrue();
            assertThat(r.firstSolvedAt()).isEqualTo(FIRST_SOLVE);
            assertThat(r.code()).isEqualTo("code");
            assertThat(service.attempts(SLUG, JAVA)).singleElement().satisfies(a -> assertThat(a.status()).isEqualTo("accepted"));
        }

        @Test
        void acceptedAfterViewingSolutionIsNotClean() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest(null, null, null, true, null));

            ProgressResponse r = service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.solvedClean()).isFalse();
        }

        @Test
        void acceptedAfterAHintIsNotClean() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest(null, null, 1, null, null));

            assertThat(service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED).solvedClean()).isFalse();
        }

        @Test
        void failedFirstSubmissionMarksAttempted() {
            ProgressResponse r = service.recordSubmission(SLUG, Language.JAVA, "code", WRONG);

            assertThat(r.status()).isEqualTo(ProgressRecord.ATTEMPTED);
            assertThat(r.firstSolvedAt()).isNull();
            assertThat(r.solvedClean()).isFalse();
        }

        @Test
        void failedSubmissionNeverUnsolvesAProblem() {
            service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            ProgressResponse r = service.recordSubmission(SLUG, Language.JAVA, "broken code", WRONG);

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.firstSolvedAt()).isEqualTo(FIRST_SOLVE);
            assertThat(r.solvedClean()).isTrue();
        }

        @Test
        void keepsTheTimeOfTheFirstSolve() {
            service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            ProgressResponse r = serviceFor(SIGNED_IN, NOW.plusSeconds(3600)).recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            assertThat(r.firstSolvedAt()).isEqualTo(FIRST_SOLVE);
        }

        @Test
        void solvesOnlyTheLanguageItWasJudgedIn() {
            service.update(SLUG, JAVA, new ProgressUpdateRequest(null, null, 1, null, null));

            ProgressResponse python = service.recordSubmission(SLUG, Language.PYTHON, "class Solution: pass", ACCEPTED);

            assertThat(python.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(python.solvedClean()).isTrue();
            assertThat(service.get(SLUG, JAVA).status()).isEqualTo(ProgressRecord.NEW);
        }

        @Test
        void isNotSavedWhenSignedOut() {
            ProgressResponse r = signedOut.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            assertThat(r.status()).isEqualTo(ProgressRecord.NEW);
            assertThat(rows("progress")).isZero();
            assertThat(rows("attempts")).isZero();
        }
    }

    @Nested
    class RecordRun {
        @Test
        void marksNewProblemAsAttempted() {
            service.recordRun(SLUG, Language.JAVA, "code");

            ProgressResponse r = service.get(SLUG, JAVA);
            assertThat(r.status()).isEqualTo(ProgressRecord.ATTEMPTED);
            assertThat(r.code()).isEqualTo("code");
        }

        @Test
        void keepsASolvedProblemSolved() {
            service.recordSubmission(SLUG, Language.JAVA, "code", ACCEPTED);

            service.recordRun(SLUG, Language.JAVA, "new idea");

            ProgressResponse r = service.get(SLUG, JAVA);
            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.firstSolvedAt()).isEqualTo(FIRST_SOLVE);
            assertThat(r.code()).isEqualTo("new idea");
        }

        @Test
        void isNotSavedWhenSignedOut() {
            signedOut.recordRun(SLUG, Language.JAVA, "code");

            assertThat(rows("progress")).isZero();
        }
    }
}
