package dev.trace.progress;

import dev.trace.common.BadRequestException;
import dev.trace.progress.dto.AttemptResponse;
import dev.trace.progress.dto.ProgressResponse;
import dev.trace.progress.dto.ProgressUpdateRequest;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ProgressService {
    private static final int MAX_SECONDS_PER_UPDATE = 600;
    private static final int ATTEMPT_HISTORY = 20;
    private static final int MAX_TEXT = 100_000;

    private final ProgressRepository progress;
    private final AttemptRepository attempts;
    private final Clock clock;

    public ProgressResponse get(String slug) {
        return ProgressMapper.toResponse(find(slug));
    }

    public Map<String, ProgressRecord> all() {
        return progress.findAll().stream().collect(Collectors.toMap(ProgressRecord::slug, Function.identity()));
    }

    public List<AttemptResponse> attempts(String slug) {
        return attempts.findLatest(checked(slug), ATTEMPT_HISTORY).stream().map(ProgressMapper::toResponse).toList();
    }

    public ProgressResponse update(String slug, ProgressUpdateRequest request) {
        ProgressRecord current = find(slug);
        ProgressRecord updated = current
                .withCode(limited(request.code(), current.code()))
                .withNotes(limited(request.notes(), current.notes()))
                .withHintsRevealed(Math.max(current.hintsRevealed(), orZero(request.hintsRevealed())))
                .withSolutionViewed(current.solutionViewed() || Boolean.TRUE.equals(request.solutionViewed()))
                .withTimeSpentSec(current.timeSpentSec() + Math.clamp(orZero(request.addSeconds()), 0, MAX_SECONDS_PER_UPDATE))
                .withUpdatedAt(now());
        progress.save(updated);
        return ProgressMapper.toResponse(updated);
    }

    public void recordRun(String slug, String code) {
        ProgressRecord current = find(slug);
        String status = current.isSolved() ? ProgressRecord.SOLVED : ProgressRecord.ATTEMPTED;
        progress.save(current.withStatus(status).withCode(code).withUpdatedAt(now()));
    }

    public ProgressResponse recordSubmission(String slug, String code, SubmissionOutcome outcome) {
        String timestamp = now();
        attempts.insert(new AttemptRecord(0, slug, outcome.status(), outcome.passed(), outcome.total(),
                outcome.runtimeMs(), code, timestamp));
        ProgressRecord current = find(slug);
        boolean firstSolve = outcome.accepted() && !current.isSolved();
        boolean clean = firstSolve && current.hintsRevealed() == 0 && !current.solutionViewed();
        ProgressRecord updated = current
                .withStatus(outcome.accepted() || current.isSolved() ? ProgressRecord.SOLVED : ProgressRecord.ATTEMPTED)
                .withSolvedClean(current.solvedClean() || clean)
                .withFirstSolvedAt(firstSolve ? timestamp : current.firstSolvedAt())
                .withCode(code)
                .withUpdatedAt(timestamp);
        progress.save(updated);
        return ProgressMapper.toResponse(updated);
    }

    private ProgressRecord find(String slug) {
        return progress.find(checked(slug)).orElseGet(() -> ProgressRecord.empty(slug));
    }

    private static String checked(String slug) {
        if (slug == null || !slug.matches("[a-z0-9-]{1,100}")) throw new BadRequestException("Invalid problem id");
        return slug;
    }

    private static String limited(String value, String fallback) {
        if (value == null) return fallback;
        if (value.length() > MAX_TEXT) throw new BadRequestException("Text is too long");
        return value;
    }

    private static int orZero(Integer value) {
        return value == null ? 0 : value;
    }

    private String now() {
        return OffsetDateTime.now(clock).withNano(0).toString();
    }
}
