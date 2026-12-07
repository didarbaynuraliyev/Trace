package dev.trace.runner;

import java.lang.reflect.Method;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;

final class Judge {
    private static final long REFERENCE_LIMIT_MS = 15_000;
    private static final long STRESS_FLOOR_MS = 1_000;

    private final Path job;
    private final Map<String, Object> spec;
    private final Language language;
    private final String mode;
    private final String compare;
    private final long timeLimit;
    private final boolean full;
    private Loaded ref;
    private Submission submission;
    private Method checker;
    private boolean halt;

    record Outcome(Map<String, Object> result, boolean halt) {
    }

    record Loaded(Class<?> cls, ClassLoader loader) {
    }

    private record Expected(Object value, double millis, TestReport problem) {
    }

    private Judge(Path job, Map<String, Object> spec, Language language) {
        this.job = job;
        this.spec = spec;
        this.language = language;
        this.mode = Jobs.text(spec.get("mode"), "run");
        this.compare = Jobs.text(spec.get("compare"), "exact");
        this.timeLimit = Jobs.number(spec.get("timeLimitMs"), 2000);
        this.full = Boolean.TRUE.equals(spec.get("fullValues"));
    }

    static Outcome run(Path job) throws Exception {
        Map<String, Object> spec = Jobs.readSpec(job);
        Language language = Language.of(spec.get("language"));
        if (ProjectJudge.KIND.equals(spec.get("kind"))) {
            return language == Language.JAVA ? ProjectJudge.run(job, spec) : HarnessProjectJudge.run(job, spec, language);
        }
        Judge judge = new Judge(job, spec, language);
        Map<String, Object> result = judge.judge();
        return new Outcome(result, judge.halt);
    }

    private Map<String, Object> judge() throws Exception {
        List<String> support = Jobs.strings(spec.get("supportClasses"));
        Workspace.Compiled refBuild = Workspace.compile(job.resolve("ref"), job.resolve("work/ref"), support);
        if (!refBuild.ok()) throw new ReferenceException("Reference solution does not compile: " + Json.write(refBuild.errors()));
        Submission.Opened opened = language == Language.JAVA ? openJava(refBuild, support) : openHarness(refBuild);
        if (opened.failure() != null) return opened.failure();
        try (Submission open = opened.submission()) {
            submission = open;
            return runTests(tests());
        }
    }

    private Submission.Opened openJava(Workspace.Compiled refBuild, List<String> support) throws Exception {
        Workspace.Compiled userBuild = Workspace.compile(job.resolve("user"), job.resolve("work/user"), support);
        if (!userBuild.ok()) return Submission.Opened.failed(Results.compileError(userBuild.errors()));
        try {
            ref = load(refBuild);
            Loaded user = load(userBuild);
            Invoker.validate(user.cls(), spec);
            return Submission.Opened.ready(new JavaSubmission(user.cls(), user.loader(), spec));
        } catch (SignatureException e) {
            return Submission.Opened.failed(Results.failure("signature_error", e.getMessage()));
        }
    }

    private Submission.Opened openHarness(Workspace.Compiled refBuild) throws Exception {
        try {
            ref = load(refBuild);
        } catch (SignatureException e) {
            return Submission.Opened.failed(Results.failure("signature_error", e.getMessage()));
        }
        return HarnessSubmission.open(language, job, spec, ref);
    }

    private Loaded load(Workspace.Compiled build) throws Exception {
        URLClassLoader loader = new URLClassLoader(new URL[]{build.out().toUri().toURL()}, Judge.class.getClassLoader());
        String className = Invoker.className(spec);
        try {
            return new Loaded(Class.forName(className, false, loader), loader);
        } catch (ClassNotFoundException e) {
            throw new SignatureException("Your code must define a class named " + className);
        }
    }

    private List<Map<String, Object>> tests() throws Exception {
        List<Map<String, Object>> tests = new ArrayList<>(Jobs.maps(spec.get("tests")));
        boolean generator = Files.exists(job.resolve("ref/Generator.java"));
        if (!mode.equals("run") && generator) tests.addAll(Generated.tests(ref.loader()));
        return tests;
    }

    private Map<String, Object> runTests(List<Map<String, Object>> tests) throws Exception {
        List<Map<String, Object>> reports = new ArrayList<>();
        String status = "accepted";
        for (Map<String, Object> test : tests) {
            TestReport report = runTest(test);
            reports.add(report.data());
            if (!report.passed() && status.equals("accepted")) status = report.status();
            if (report.fatal() || !report.passed() && mode.equals("submit")) break;
        }
        return Results.summary(mode, status, reports, tests.size());
    }

    private TestReport runTest(Map<String, Object> test) throws Exception {
        Map<String, Object> input = Jobs.map(test.get("input"));
        Expected expected = expected(test, input);
        if (expected.problem() != null) return expected.problem();
        Execution.Outcome out;
        try {
            out = submission.run(input, limitFor(test, expected.millis()));
        } catch (InvalidInputException e) {
            return TestReport.invalid(test, input, e.getMessage(), full);
        }
        return grade(test, input, expected.value(), out);
    }

    private static Callable<Object> asJson(Invoker.Prepared prepared) {
        return () -> Types.toJson(prepared.runNow());
    }

    private Expected expected(Map<String, Object> test, Map<String, Object> input) throws Exception {
        if (test.containsKey("expected")) return new Expected(test.get("expected"), 0, null);
        if ("roundtrip".equals(spec.get("kind"))) return new Expected(firstArgument(input), 0, null);
        try {
            Invoker.Prepared prepared = Invoker.prepare(ref.cls(), spec, input, ref.loader());
            Execution.Outcome out = Execution.run(asJson(prepared), REFERENCE_LIMIT_MS);
            return referenceOutcome(test, input, out);
        } catch (InvalidInputException e) {
            return new Expected(null, 0, TestReport.invalid(test, input, e.getMessage(), full));
        }
    }

    private Expected referenceOutcome(Map<String, Object> test, Map<String, Object> input, Execution.Outcome out) {
        if (out.timedOut()) {
            halt = true;
            throw new ReferenceException("Reference solution timed out on " + test.get("label"));
        }
        if (out.error() == null) return new Expected(out.value(), out.millis(), null);
        String message = "This input breaks the problem constraints (reference solution threw "
                + Results.describe(out.error()) + ")";
        return new Expected(null, 0, TestReport.invalid(test, input, message, full));
    }

    private Object firstArgument(Map<String, Object> input) {
        return input.isEmpty() ? null : input.values().iterator().next();
    }

    private long limitFor(Map<String, Object> test, double referenceMillis) {
        if (!Boolean.TRUE.equals(test.get("generated"))) return language.scale(timeLimit);
        return language.scale(Math.max(STRESS_FLOOR_MS, (long) (referenceMillis * 10) + 500));
    }

    private TestReport grade(Map<String, Object> test, Map<String, Object> input, Object expected, Execution.Outcome out)
            throws ReflectiveOperationException {
        if (out.timedOut()) {
            halt = true;
            return TestReport.graded("time_limit", test, input, expected, null, out, full);
        }
        if (out.error() instanceof WrongAnswerException) return TestReport.graded("wrong_answer", test, input, expected, null, out, full);
        if (out.error() != null) return TestReport.graded("runtime_error", test, input, expected, null, out, full);
        Object actual = out.value();
        String problem = verdict(input, expected, actual);
        TestReport report = TestReport.graded(problem == null ? "passed" : "wrong_answer", test, input, expected, actual, out, full);
        return problem == null || problem.isEmpty() ? report : report.note(problem);
    }

    private String verdict(Map<String, Object> input, Object expected, Object actual) throws ReflectiveOperationException {
        if (!"custom".equals(compare)) return Compare.matches(expected, actual, compare) ? null : "";
        if (checker == null) {
            checker = Class.forName("Checker", true, ref.loader()).getDeclaredMethod("check", Map.class, Object.class, Object.class);
            checker.setAccessible(true);
        }
        return (String) checker.invoke(null, input, expected, actual);
    }
}
