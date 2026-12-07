package dev.trace.judge;

import dev.trace.common.BadRequestException;
import dev.trace.config.TraceProperties;
import dev.trace.content.ContentRepository;
import dev.trace.content.Language;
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
    private static final String SUBMIT = "submit";
    static final String TRACE_JAVA_ONLY = "Visualize my code works with Java only for now. Switch the editor to Java to step through your code.";

    private final ContentRepository content;
    private final JobSpecFactory specs;
    private final JobWorkspace workspace;
    private final JobExecutor executor;
    private final ProgressService progress;
    private final TraceProperties properties;
    private final ProjectFileSet projectFiles;

    public JudgeResult run(String slug, RunRequest request) {
        ProblemContent problem = content.load(slug, Language.of(request.language()));
        if (problem.isProject()) return project(problem, request.files(), "run");
        String code = validCode(request.code());
        List<Map<String, Object>> tests = new ArrayList<>(specs.examples(problem));
        tests.addAll(specs.custom(customInputs(request.customInputs())));
        JudgeResult result = judge(problem, code, specs.judge(problem, "run", tests));
        progress.recordRun(slug, problem.language(), code);
        return result;
    }

    public JudgeResult submit(String slug, SubmitRequest request) {
        ProblemContent problem = content.load(slug, Language.of(request.language()));
        if (problem.isProject()) return project(problem, request.files(), "submit");
        String code = validCode(request.code());
        List<Map<String, Object>> tests = new ArrayList<>(specs.examples(problem));
        tests.addAll(specs.hidden(problem));
        JudgeResult result = judge(problem, code, specs.judge(problem, "submit", tests));
        if (result.tests() != null) progress.recordSubmission(slug, problem.language(), code, JudgeMapper.toOutcome(result));
        return result;
    }

    public TraceResult trace(String slug, TraceRequest request) {
        if (Language.of(request.language()) != Language.JAVA) throw new BadRequestException(TRACE_JAVA_ONLY);
        ProblemContent problem = content.load(slug, Language.JAVA);
        if (problem.isProject()) throw new BadRequestException("Step-through tracing is not available for projects");
        String code = validCode(request.code());
        if (request.input() == null || !request.input().isObject()) throw new BadRequestException("Choose an input to trace");
        Map<String, Object> spec = specs.trace(problem, request.input(), MAX_TRACE_STEPS);
        return execute(problem, code, spec, "trace", properties.runner().traceTimeout(), TraceResult.class);
    }

    public SystemInfoResponse systemInfo() {
        return JudgeMapper.toSystemInfo(executor.runner(), Runtime.version().toString());
    }

    private JudgeResult judge(ProblemContent problem, String code, Map<String, Object> spec) {
        return execute(problem, code, spec, "judge", properties.runner().judgeTimeout(), JudgeResult.class);
    }

    private JudgeResult project(ProblemContent problem, Map<String, String> files, String mode) {
        Map<String, String> valid = projectFiles.validated(problem, files);
        boolean submit = SUBMIT.equals(mode);
        Path job = workspace.createProject(problem, valid, specs.project(problem, mode), submit);
        JudgeResult result = execute(job, problem.language(), "judge", properties.runner().judgeTimeout(), JudgeResult.class);
        String slug = problem.entry().slug();
        String code = projectFiles.asCode(valid);
        if (!submit) progress.recordRun(slug, problem.language(), code);
        else if (result.tests() != null) progress.recordSubmission(slug, problem.language(), code, JudgeMapper.toOutcome(result));
        return result;
    }

    private <T> T execute(ProblemContent problem, String code, Map<String, Object> spec, String command,
                          Duration timeout, Class<T> type) {
        return execute(workspace.create(problem, code, spec), problem.language(), command, timeout, type);
    }

    private <T> T execute(Path job, Language language, String command, Duration timeout, Class<T> type) {
        try {
            String output = executor.execute(command, job, timeout, language);
            return workspace.result(job, type, output);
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
