package dev.trace.progress;

import dev.trace.account.CurrentAccount;
import dev.trace.common.BadRequestException;
import dev.trace.progress.dto.AttemptResponse;
import dev.trace.progress.dto.ProgressResponse;
import dev.trace.progress.dto.ProgressUpdateRequest;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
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
    private final CurrentAccount account;
    private final Clock clock;

    public ProgressResponse get(String slug) {
        String problem = checked(slug);
        return ProgressMapper.toResponse(account.id()
                .map(user -> find(user, problem))
                .orElseGet(() -> ProgressRecord.empty(null, problem)));
    }

    public Map<String, ProgressRecord> all() {
        return account.id().map(progress::findAll).orElseGet(List::of).stream()
                .collect(Collectors.toMap(ProgressRecord::slug, Function.identity()));
    }

    public List<AttemptResponse> attempts(String slug) {
        String problem = checked(slug);
        return account.id().map(user -> attempts.findLatest(user, problem, ATTEMPT_HISTORY)).orElseGet(List::of)
                .stream().map(ProgressMapper::toResponse).toList();
    }

    public ProgressResponse update(String slug, ProgressUpdateRequest request) {
        String user = account.requireId();
        String problem = checked(slug);
        progress.edit(new ProgressEdit(user, problem, limited(request.code()), limited(request.notes()),
                Math.max(0, orZero(request.hintsRevealed())), Boolean.TRUE.equals(request.solutionViewed()),
                Math.clamp(orZero(request.addSeconds()), 0, MAX_SECONDS_PER_UPDATE), now()));
        return ProgressMapper.toResponse(find(user, problem));
    }

    public void recordRun(String slug, String code) {
        account.id().ifPresent(user -> progress.recordRun(user, checked(slug), code, now()));
    }

    public ProgressResponse recordSubmission(String slug, String code, SubmissionOutcome outcome) {
        String problem = checked(slug);
        Optional<String> user = account.id();
        if (user.isEmpty()) return ProgressMapper.toResponse(ProgressRecord.empty(null, problem));
        return recordSubmission(user.get(), problem, code, outcome);
    }

    private ProgressResponse recordSubmission(String user, String slug, String code, SubmissionOutcome outcome) {
        String timestamp = now();
        attempts.insert(new AttemptRecord(0, user, slug, outcome.status(), outcome.passed(), outcome.total(),
                outcome.runtimeMs(), code, timestamp));
        String status = outcome.accepted() ? ProgressRecord.SOLVED : ProgressRecord.ATTEMPTED;
        progress.recordSubmission(user, slug, status, code, timestamp);
        return ProgressMapper.toResponse(find(user, slug));
    }

    private ProgressRecord find(String user, String slug) {
        return progress.find(user, slug).orElseGet(() -> ProgressRecord.empty(user, slug));
    }

    private static String checked(String slug) {
        if (slug == null || !slug.matches("[a-z0-9-]{1,100}")) throw new BadRequestException("Invalid problem id");
        return slug;
    }

    private static String limited(String value) {
        if (value == null) return null;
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
