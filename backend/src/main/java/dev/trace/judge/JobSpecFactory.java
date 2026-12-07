package dev.trace.judge;

import dev.trace.content.ProblemContent;
import dev.trace.content.ProblemMeta;
import dev.trace.content.TestsFile;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

@Component
public class JobSpecFactory {
    private static final long DEFAULT_TIME_LIMIT_MS = 2000;
    private static final String LANGUAGE = "language";

    public Map<String, Object> judge(ProblemContent problem, String mode, List<Map<String, Object>> tests) {
        Map<String, Object> spec = base(problem);
        spec.put("mode", mode);
        spec.put("tests", tests);
        return spec;
    }

    public Map<String, Object> project(ProblemContent problem, String mode) {
        Map<String, Object> spec = new LinkedHashMap<>();
        spec.put("kind", ProblemMeta.PROJECT);
        spec.put("mode", mode);
        spec.put("timeLimitMs", Objects.requireNonNullElse(problem.meta().timeLimitMs(), DEFAULT_TIME_LIMIT_MS));
        spec.put(LANGUAGE, problem.language().id());
        return spec;
    }

    public Map<String, Object> trace(ProblemContent problem, JsonNode input, int maxSteps) {
        Map<String, Object> spec = base(problem);
        spec.put("input", input);
        spec.put("maxSteps", maxSteps);
        return spec;
    }

    public List<Map<String, Object>> examples(ProblemContent problem) {
        return labelled(problem.tests().examples(), "Example", false);
    }

    public List<Map<String, Object>> hidden(ProblemContent problem) {
        return labelled(problem.tests().hidden(), "Hidden test", true);
    }

    public List<Map<String, Object>> custom(List<JsonNode> inputs) {
        List<Map<String, Object>> tests = new ArrayList<>();
        for (JsonNode input : inputs) {
            Map<String, Object> test = new LinkedHashMap<>();
            test.put("label", "Custom " + (tests.size() + 1));
            test.put("input", input);
            tests.add(test);
        }
        return tests;
    }

    private static List<Map<String, Object>> labelled(List<TestsFile.TestCase> cases, String label, boolean hidden) {
        List<Map<String, Object>> tests = new ArrayList<>();
        for (TestsFile.TestCase c : Objects.requireNonNullElse(cases, List.<TestsFile.TestCase>of())) {
            Map<String, Object> test = new LinkedHashMap<>();
            test.put("label", label + " " + (tests.size() + 1));
            test.put("hidden", hidden);
            test.put("input", c.input());
            if (c.expected() != null) test.put("expected", c.expected());
            tests.add(test);
        }
        return tests;
    }

    private static Map<String, Object> base(ProblemContent problem) {
        ProblemMeta meta = problem.meta();
        Map<String, Object> spec = new LinkedHashMap<>();
        spec.put(LANGUAGE, problem.language().id());
        spec.put("signature", meta.signature());
        spec.put("kind", Objects.requireNonNullElse(meta.kind(), "function"));
        spec.put("roundtrip", meta.roundtrip());
        spec.put("compare", Objects.requireNonNullElse(meta.compare(), "exact"));
        spec.put("supportClasses", Objects.requireNonNullElse(meta.supportClasses(), List.of()));
        spec.put("timeLimitMs", Objects.requireNonNullElse(meta.timeLimitMs(), DEFAULT_TIME_LIMIT_MS));
        putIfPresent(spec, "className", meta.className());
        putIfPresent(spec, "design", meta.design());
        putIfPresent(spec, "inPlace", meta.inPlace());
        putIfPresent(spec, "cycle", meta.cycle());
        putIfPresent(spec, "nodeRefs", meta.nodeRefs());
        putIfPresent(spec, "output", meta.output());
        putIfPresent(spec, "distinctFrom", meta.distinctFrom());
        return spec;
    }

    private static void putIfPresent(Map<String, Object> spec, String key, Object value) {
        if (value != null) spec.put(key, value);
    }
}
