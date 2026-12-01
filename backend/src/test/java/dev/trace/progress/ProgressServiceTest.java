package dev.trace.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.trace.account.Account;
import dev.trace.account.CurrentAccount;
import dev.trace.common.BadRequestException;
import dev.trace.common.SignInRequiredException;
import dev.trace.progress.dto.ProgressResponse;
import dev.trace.progress.dto.ProgressUpdateRequest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProgressServiceTest {
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-10-28T10:00:00Z"), ZoneOffset.UTC);
    private static final String USER = "user-1";
    private static final CurrentAccount SIGNED_IN = () -> Optional.of(new Account(USER, "ana@example.com"));
    private static final CurrentAccount SIGNED_OUT = Optional::empty;

    @Mock
    private ProgressRepository progressRepository;
    @Mock
    private AttemptRepository attemptRepository;

    private ProgressService service;
    private ProgressService signedOut;

    @BeforeEach
    void setUp() {
        service = new ProgressService(progressRepository, attemptRepository, SIGNED_IN, CLOCK);
        signedOut = new ProgressService(progressRepository, attemptRepository, SIGNED_OUT, CLOCK);
    }

    @Nested
    class Get {
        @Test
        void readsTheSignedInAccountsProgress() {
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.of(ProgressRecord.empty(USER, "two-sum").withNotes("mine")));

            assertThat(service.get("two-sum").notes()).isEqualTo("mine");
        }

        @Test
        void showsEmptyProgressWhenSignedOut() {
            ProgressResponse r = signedOut.get("two-sum");

            assertThat(r.status()).isEqualTo(ProgressRecord.NEW);
            verifyNoInteractions(progressRepository);
        }
    }

    @Nested
    class All {
        @Test
        void readsOnlyTheSignedInAccountsProgress() {
            when(progressRepository.findAll(USER)).thenReturn(List.of(ProgressRecord.empty(USER, "two-sum")));

            assertThat(service.all()).containsOnlyKeys("two-sum");
        }

        @Test
        void isEmptyWhenSignedOut() {
            assertThat(signedOut.all()).isEmpty();
            verifyNoInteractions(progressRepository);
        }
    }

    @Nested
    class Attempts {
        @Test
        void readsOnlyTheSignedInAccountsAttempts() {
            when(attemptRepository.findLatest(USER, "two-sum", 20)).thenReturn(List.of());

            assertThat(service.attempts("two-sum")).isEmpty();
            verify(attemptRepository).findLatest(USER, "two-sum", 20);
        }

        @Test
        void isEmptyWhenSignedOut() {
            assertThat(signedOut.attempts("two-sum")).isEmpty();
            verifyNoInteractions(attemptRepository);
        }
    }

    @Nested
    class Update {
        @Test
        void neverLowersHintsAndAccumulatesTime() {
            ProgressRecord stored = ProgressRecord.empty(USER, "two-sum").withHintsRevealed(2).withTimeSpentSec(30);
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.of(stored));

            ProgressResponse r = service.update("two-sum", new ProgressUpdateRequest(null, "note", 1, null, 45));

            assertThat(r.hintsRevealed()).isEqualTo(2);
            assertThat(r.timeSpentSec()).isEqualTo(75);
            assertThat(r.notes()).isEqualTo("note");
        }

        @Test
        void capsTimeAddedInOneUpdate() {
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.empty());

            ProgressResponse r = service.update("two-sum", new ProgressUpdateRequest(null, null, null, null, 99_999));

            assertThat(r.timeSpentSec()).isEqualTo(600);
        }

        @Test
        void savesUnderTheSignedInAccount() {
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.empty());

            service.update("two-sum", new ProgressUpdateRequest("code", null, null, null, null));

            ArgumentCaptor<ProgressRecord> saved = ArgumentCaptor.forClass(ProgressRecord.class);
            verify(progressRepository).save(saved.capture());
            assertThat(saved.getValue().userId()).isEqualTo(USER);
        }

        @Test
        void needsSignInToSave() {
            assertThatThrownBy(() -> signedOut.update("two-sum", new ProgressUpdateRequest("code", null, null, null, null)))
                    .isInstanceOf(SignInRequiredException.class);
            verifyNoInteractions(progressRepository);
        }

        @Test
        void rejectsMalformedSlug() {
            assertThatThrownBy(() -> service.update("../etc", new ProgressUpdateRequest(null, null, null, null, null)))
                    .isInstanceOf(BadRequestException.class);
        }
    }

    @Nested
    class RecordSubmission {
        @Test
        void firstAcceptedWithoutHelpCountsAsClean() {
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.empty());

            ProgressResponse r = service.recordSubmission("two-sum", "code", new SubmissionOutcome("accepted", 5, 5, 1.0));

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.solvedClean()).isTrue();
            assertThat(r.firstSolvedAt()).isEqualTo("2026-10-28T10:00Z");
            ArgumentCaptor<AttemptRecord> attempt = ArgumentCaptor.forClass(AttemptRecord.class);
            verify(attemptRepository).insert(attempt.capture());
            assertThat(attempt.getValue().userId()).isEqualTo(USER);
        }

        @Test
        void acceptedAfterViewingSolutionIsNotClean() {
            ProgressRecord stored = ProgressRecord.empty(USER, "two-sum").withSolutionViewed(true);
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.of(stored));

            ProgressResponse r = service.recordSubmission("two-sum", "code", new SubmissionOutcome("accepted", 5, 5, 1.0));

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.solvedClean()).isFalse();
        }

        @Test
        void failedSubmissionNeverUnsolvesAProblem() {
            ProgressRecord stored = ProgressRecord.empty(USER, "two-sum").withStatus(ProgressRecord.SOLVED);
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.of(stored));

            service.recordSubmission("two-sum", "code", new SubmissionOutcome("wrong_answer", 3, 5, 1.0));

            ArgumentCaptor<ProgressRecord> saved = ArgumentCaptor.forClass(ProgressRecord.class);
            verify(progressRepository).save(saved.capture());
            assertThat(saved.getValue().status()).isEqualTo(ProgressRecord.SOLVED);
        }

        @Test
        void isNotSavedWhenSignedOut() {
            ProgressResponse r = signedOut.recordSubmission("two-sum", "code", new SubmissionOutcome("accepted", 5, 5, 1.0));

            assertThat(r.status()).isEqualTo(ProgressRecord.NEW);
            verifyNoInteractions(progressRepository, attemptRepository);
        }
    }

    @Nested
    class RecordRun {
        @Test
        void marksNewProblemAsAttempted() {
            when(progressRepository.find(USER, "two-sum")).thenReturn(Optional.empty());

            service.recordRun("two-sum", "code");

            ArgumentCaptor<ProgressRecord> saved = ArgumentCaptor.forClass(ProgressRecord.class);
            verify(progressRepository).save(saved.capture());
            assertThat(saved.getValue().status()).isEqualTo(ProgressRecord.ATTEMPTED);
            assertThat(saved.getValue().code()).isEqualTo("code");
        }

        @Test
        void isNotSavedWhenSignedOut() {
            signedOut.recordRun("two-sum", "code");

            verifyNoInteractions(progressRepository);
        }
    }
}
