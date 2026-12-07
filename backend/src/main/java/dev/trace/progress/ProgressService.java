package dev.trace.progress;

import dev.trace.account.CurrentAccount;
import dev.trace.common.BadRequestException;
import dev.trace.common.LanguageNotOfferedException;
import dev.trace.content.ContentRepository;
import dev.trace.content.Language;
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
    private final ContentRepository content;
    private final CurrentAccount account;
    private final Clock clock;

    public ProgressResponse get(String slug, String language) {
        String problem = checked(slug);
        Language chosen = offered(problem, language);
        return ProgressMapper.toResponse(account.id()
                .map(user -> find(user, problem, chosen))
                .orElseGet(() -> ProgressRecord.empty(null, problem, chosen.id())));
    }

    public Map<String, ProgressRecord> all(Language language) {
        return account.id().map(user -> progress.findAll(user, language.id())).orElseGet(List::of).stream()
                .collect(Collectors.toMap(ProgressRecord::slug, Function.identity()));
    }

    public List<AttemptResponse> attempts(String slug, String language) {
        String problem = checked(slug);
        Language chosen = offered(problem, language);
        return account.id().map(user -> attempts.findLatest(user, problem, chosen.id(), ATTEMPT_HISTORY)).orElseGet(List::of)
                .stream().map(ProgressMapper::toResponse).toList();
    }

    public ProgressResponse update(String slug, String language, ProgressUpdateRequest request) {
        String user = account.requireId();
        String problem = checked(slug);
        Language chosen = offered(problem, language);
        progress.edit(new ProgressEdit(user, problem, chosen.id(), limited(request.code()), limited(request.notes()),
                Math.max(0, orZero(request.hintsRevealed())), Boolean.TRUE.equals(request.solutionViewed()),
                Math.clamp(orZero(request.addSeconds()), 0, MAX_SECONDS_PER_UPDATE), now()));
        return ProgressMapper.toResponse(find(user, problem, chosen));
    }

    public void recordRun(String slug, Language language, String code) {
        account.id().ifPresent(user -> progress.recordRun(user, checked(slug), language.id(), code, now()));
    }

    public ProgressResponse recordSubmission(String slug, Language language, String code, SubmissionOutcome outcome) {
        String problem = checked(slug);
        Optional<String> user = account.id();
        if (user.isEmpty()) return ProgressMapper.toResponse(ProgressRecord.empty(null, problem, language.id()));
        return recordSubmission(user.get(), problem, language, code, outcome);
    }

    private ProgressResponse recordSubmission(String user, String slug, Language language, String code, SubmissionOutcome outcome) {
        String timestamp = now();
        attempts.insert(new AttemptRecord(0, user, slug, language.id(), outcome.status(), outcome.passed(), outcome.total(),
                outcome.runtimeMs(), code, timestamp));
        String status = outcome.accepted() ? ProgressRecord.SOLVED : ProgressRecord.ATTEMPTED;
        progress.recordSubmission(user, slug, language.id(), status, code, timestamp);
        return ProgressMapper.toResponse(find(user, slug, language));
    }

    private ProgressRecord find(String user, String slug, Language language) {
        return progress.find(user, slug, language.id()).orElseGet(() -> ProgressRecord.empty(user, slug, language.id()));
    }

    private Language offered(String slug, String language) {
        Language chosen = Language.of(language);
        if (!content.offers(slug, chosen)) throw new LanguageNotOfferedException(chosen.label());
        return chosen;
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
