package dev.trace.runner;

import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

final class HarnessSubmission implements Submission {
    private static final Logger log = LoggerFactory.getLogger(HarnessSubmission.class);
    private static final long LOAD_LIMIT_MS = 10_000;
    private static final long GRACE_MS = 2_000;
    private static final String STACK_OVERFLOW = "Stack overflow.";

    private final Harness harness;
    private final Language language;
    private final Class<?> reference;
    private final ClassLoader loader;
    private final Map<String, Object> spec;

    private HarnessSubmission(Harness harness, Language language, Judge.Loaded reference, Map<String, Object> spec) {
        this.harness = harness;
        this.language = language;
        this.reference = reference.cls();
        this.loader = reference.loader();
        this.spec = spec;
    }

    static Submission.Opened open(Language language, Path job, Map<String, Object> spec, Judge.Loaded reference) throws Exception {
        Harness harness = Harness.start(language.toolchain().harness(job));
        Harness.Reply reply = harness.request(setup(language, job, spec), LOAD_LIMIT_MS);
        Map<String, Object> failure = loadFailure(language, reply);
        if (failure == null) return Submission.Opened.ready(new HarnessSubmission(harness, language, reference, spec));
        if (reply.ended()) log.debug("The {} harness stopped while loading: {}", language.title(), harness.errors());
        harness.close();
        return Submission.Opened.failed(failure);
    }

    @Override
    public Execution.Outcome run(Map<String, Object> input, long limitMs) throws InterruptedException {
        Invoker.prepare(reference, spec, input, loader);
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("input", input);
        request.put("limitMs", limitMs);
        return outcome(harness.request(request, limitMs + GRACE_MS));
    }

    @Override
    public void close() {
        harness.close();
    }

    private static Map<String, Object> setup(Language language, Path job, Map<String, Object> spec) {
        Map<String, Object> shape = new LinkedHashMap<>(spec);
        shape.remove("tests");
        Map<String, Object> setup = new LinkedHashMap<>(language.toolchain().limits());
        setup.put("file", job.resolve("user").resolve(language.userFile()).toString());
        setup.put("spec", shape);
        return setup;
    }

    private static Map<String, Object> loadFailure(Language language, Harness.Reply reply) {
        if (reply.timedOut()) {
            return Results.failure("time_limit", "Loading " + language.userFile() + " took longer than " + LOAD_LIMIT_MS / 1000 + " s");
        }
        if (reply.ended()) return Results.failure("runtime_error", stopped(language, reply.exitCode()));
        Map<String, Object> message = reply.message();
        if (message.containsKey("compileErrors")) return Results.compileError(Jobs.maps(message.get("compileErrors")));
        if (message.containsKey("signatureError")) return Results.failure("signature_error", Jobs.text(message.get("signatureError"), ""));
        return null;
    }

    private Execution.Outcome outcome(Harness.Reply reply) {
        if (reply.timedOut()) return new Execution.Outcome(null, null, true, reply.millis(), "");
        if (reply.ended()) {
            UserCodeException crash = new UserCodeException(stopped(language, reply.exitCode(), harness.errors()), null);
            return new Execution.Outcome(null, crash, false, reply.millis(), "");
        }
        Map<String, Object> message = reply.message();
        if (message.containsKey("invalid")) throw new InvalidInputException(Jobs.text(message.get("invalid"), "Invalid input"));
        double millis = Jobs.decimal(message.get("millis"));
        String stdout = Jobs.text(message.get("stdout"), "");
        boolean timedOut = Boolean.TRUE.equals(message.get("timedOut"));
        return new Execution.Outcome(message.get("value"), timedOut ? null : error(message), timedOut, millis, stdout);
    }

    private static Throwable error(Map<String, Object> message) {
        if (message.containsKey("wrong")) return new WrongAnswerException(Jobs.text(message.get("wrong"), ""));
        if (!message.containsKey("error")) return null;
        Integer line = message.get("line") instanceof Long l ? (int) (long) l : null;
        return new UserCodeException(Jobs.text(message.get("error"), ""), line);
    }

    static String stopped(Language language, int exitCode, String errors) {
        if (errors.contains(STACK_OVERFLOW)) return "The " + language.title() + " process crashed because recursion went too deep";
        return stopped(language, exitCode);
    }

    static String stopped(Language language, int exitCode) {
        return switch (exitCode) {
            case 137 -> "The " + language.title() + " process was killed, most likely because it used too much memory";
            case 139 -> "The " + language.title() + " process crashed, most likely because recursion went too deep";
            default -> "The " + language.title() + " process stopped with exit code " + exitCode + " before the test finished";
        };
    }
}
