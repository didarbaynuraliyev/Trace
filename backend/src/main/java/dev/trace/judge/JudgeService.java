package dev.trace.judge;

import dev.trace.common.BadRequestException;
import dev.trace.config.TraceProperties;
import dev.trace.content.ContentRepository;
import dev.trace.content.ProblemContent;
import dev.trace.judge.dto.JudgeResult;
import dev.trace.judge.dto.RunRequest;
import dev.trace.judge.dto.SubmitRequest;
import dev.trace.judge.dto.SystemInfoResponse;
import dev.trace.judge.dto.TraceRequest;
import dev.trace.judge.dto.TraceResult;
import dev.trace.progress.ProgressService;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

@Service
@RequiredArgsConstructor
public class JudgeService {
    private static final int MAX_CODE_LENGTH = 100_000;
    private static final int MAX_CUSTOM_INPUTS = 5;
    private static final int MAX_TRACE_STEPS = 1500;

    private final ContentRepository content;
    private final JobSpecFactory specs;
    private final JobWorkspace workspace;
    private final JobExecutor executor;
    private final ProgressService progress;
    private final TraceProperties properties;

    public JudgeResult run(String slug, RunRequest request) {
        String code = validCode(request.code());
        ProblemContent problem = content.load(slug);
        List<Map<String, Object>> tests = new ArrayList<>(specs.examples(problem));
        tests.addAll(specs.custom(customInputs(request.customInputs())));
        JudgeResult result = judge(problem, code, specs.judge(problem, "run", tests));
        progress.recordRun(slug, code);
        return result;
    }

    public JudgeResult submit(String slug, SubmitRequest request) {
        String code = validCode(request.code());
        ProblemContent problem = content.load(slug);
        List<Map<String, Object>> tests = new ArrayList<>(specs.examples(problem));
        tests.addAll(specs.hidden(problem));
        JudgeResult result = judge(problem, code, specs.judge(problem, "submit", tests));
        if (result.tests() != null) progress.recordSubmission(slug, code, JudgeMapper.toOutcome(result));
        return result;
    }

    public TraceResult trace(String slug, TraceRequest request) {
        String code = validCode(request.code());
        if (request.input() == null || !request.input().isObject()) throw new BadRequestException("Choose an input to trace");
        ProblemContent problem = content.load(slug);
        Map<String, Object> spec = specs.trace(problem, request.input(), MAX_TRACE_STEPS);
        return execute(problem, code, spec, "trace", properties.runner().traceTimeout(), TraceResult.class);
    }

    public SystemInfoResponse systemInfo() {
        return new SystemInfoResponse(executor.runner().name(), Runtime.version().toString());
    }

    private JudgeResult judge(ProblemContent problem, String code, Map<String, Object> spec) {
        return execute(problem, code, spec, "judge", properties.runner().judgeTimeout(), JudgeResult.class);
    }

    private <T> T execute(ProblemContent problem, String code, Map<String, Object> spec, String command,
                          Duration timeout, Class<T> type) {
        Path job = workspace.create(problem, code, spec);
        try {
            executor.execute(command, job, timeout);
            return workspace.result(job, type);
        } finally {
            workspace.delete(job);
        }
    }

    private static String validCode(String code) {
        if (code == null || code.isBlank()) throw new BadRequestException("Write some code first");
        if (code.length() > MAX_CODE_LENGTH) throw new BadRequestException("The code is too long");
        return code;
    }

    private static List<JsonNode> customInputs(List<JsonNode> inputs) {
        List<JsonNode> list = Objects.requireNonNullElse(inputs, List.of());
        if (list.size() > MAX_CUSTOM_INPUTS) throw new BadRequestException("Use at most " + MAX_CUSTOM_INPUTS + " custom inputs");
        if (list.stream().anyMatch(i -> i == null || !i.isObject())) throw new BadRequestException("Each custom input must be a JSON object");
        return list;
    }
}
