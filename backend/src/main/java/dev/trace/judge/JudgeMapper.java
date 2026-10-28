package dev.trace.judge;

import dev.trace.judge.dto.JudgeResult;
import dev.trace.progress.SubmissionOutcome;

public final class JudgeMapper {
    private JudgeMapper() {
    }

    public static SubmissionOutcome toOutcome(JudgeResult result) {
        return new SubmissionOutcome(result.status(), result.passed(), result.total(), result.runtimeMs());
    }
}
