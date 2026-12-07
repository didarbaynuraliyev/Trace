package dev.trace.progress;

import dev.trace.progress.dto.AttemptResponse;
import dev.trace.progress.dto.ProgressResponse;

public final class ProgressMapper {
    private ProgressMapper() {
    }

    public static ProgressResponse toResponse(ProgressRecord r) {
        return new ProgressResponse(r.slug(), r.language(), r.status(), r.code(), r.notes(), r.hintsRevealed(),
                r.solutionViewed(), r.solvedClean(), r.timeSpentSec(), r.firstSolvedAt());
    }

    public static AttemptResponse toResponse(AttemptRecord a) {
        return new AttemptResponse(a.id(), a.language(), a.status(), a.passed(), a.total(), a.runtimeMs(), a.code(), a.createdAt());
    }
}
