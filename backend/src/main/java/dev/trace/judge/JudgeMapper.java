package dev.trace.judge;

import dev.trace.content.Language;
import dev.trace.judge.dto.JudgeResult;
import dev.trace.judge.dto.SystemInfoResponse;
import dev.trace.progress.SubmissionOutcome;

public final class JudgeMapper {
    private JudgeMapper() {
    }

    public static SubmissionOutcome toOutcome(JudgeResult result) {
        return new SubmissionOutcome(result.status(), result.passed(), result.total(), result.runtimeMs());
    }

    public static SystemInfoResponse toSystemInfo(RunnerClient runner, String javaVersion) {
        return new SystemInfoResponse(runner.name(), javaVersion, Language.ids(runner.languages()));
    }
}
