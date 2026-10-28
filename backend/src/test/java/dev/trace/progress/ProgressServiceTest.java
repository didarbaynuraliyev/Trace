package dev.trace.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.trace.common.BadRequestException;
import dev.trace.progress.dto.ProgressResponse;
import dev.trace.progress.dto.ProgressUpdateRequest;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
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

    @Mock
    private ProgressRepository progressRepository;
    @Mock
    private AttemptRepository attemptRepository;

    private ProgressService service;

    @BeforeEach
    void setUp() {
        service = new ProgressService(progressRepository, attemptRepository, CLOCK);
    }

    @Nested
    class Update {
        @Test
        void neverLowersHintsAndAccumulatesTime() {
            ProgressRecord stored = ProgressRecord.empty("two-sum").withHintsRevealed(2).withTimeSpentSec(30);
            when(progressRepository.find("two-sum")).thenReturn(Optional.of(stored));

            ProgressResponse r = service.update("two-sum", new ProgressUpdateRequest(null, "note", 1, null, 45));

            assertThat(r.hintsRevealed()).isEqualTo(2);
            assertThat(r.timeSpentSec()).isEqualTo(75);
            assertThat(r.notes()).isEqualTo("note");
        }

        @Test
        void capsTimeAddedInOneUpdate() {
            when(progressRepository.find("two-sum")).thenReturn(Optional.empty());

            ProgressResponse r = service.update("two-sum", new ProgressUpdateRequest(null, null, null, null, 99_999));

            assertThat(r.timeSpentSec()).isEqualTo(600);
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
            when(progressRepository.find("two-sum")).thenReturn(Optional.empty());

            ProgressResponse r = service.recordSubmission("two-sum", "code", new SubmissionOutcome("accepted", 5, 5, 1.0));

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.solvedClean()).isTrue();
            assertThat(r.firstSolvedAt()).isEqualTo("2026-10-28T10:00Z");
            verify(attemptRepository).insert(any(AttemptRecord.class));
        }

        @Test
        void acceptedAfterViewingSolutionIsNotClean() {
            ProgressRecord stored = ProgressRecord.empty("two-sum").withSolutionViewed(true);
            when(progressRepository.find("two-sum")).thenReturn(Optional.of(stored));

            ProgressResponse r = service.recordSubmission("two-sum", "code", new SubmissionOutcome("accepted", 5, 5, 1.0));

            assertThat(r.status()).isEqualTo(ProgressRecord.SOLVED);
            assertThat(r.solvedClean()).isFalse();
        }

        @Test
        void failedSubmissionNeverUnsolvesAProblem() {
            ProgressRecord stored = ProgressRecord.empty("two-sum").withStatus(ProgressRecord.SOLVED);
            when(progressRepository.find("two-sum")).thenReturn(Optional.of(stored));

            service.recordSubmission("two-sum", "code", new SubmissionOutcome("wrong_answer", 3, 5, 1.0));

            ArgumentCaptor<ProgressRecord> saved = ArgumentCaptor.forClass(ProgressRecord.class);
            verify(progressRepository).save(saved.capture());
            assertThat(saved.getValue().status()).isEqualTo(ProgressRecord.SOLVED);
        }
    }

    @Nested
    class RecordRun {
        @Test
        void marksNewProblemAsAttempted() {
            when(progressRepository.find("two-sum")).thenReturn(Optional.empty());

            service.recordRun("two-sum", "code");

            ArgumentCaptor<ProgressRecord> saved = ArgumentCaptor.forClass(ProgressRecord.class);
            verify(progressRepository).save(saved.capture());
            assertThat(saved.getValue().status()).isEqualTo(ProgressRecord.ATTEMPTED);
            assertThat(saved.getValue().code()).isEqualTo("code");
        }
    }
}
