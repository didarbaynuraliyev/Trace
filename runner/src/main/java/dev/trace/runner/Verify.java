package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

final class Verify {
    private static final Logger log = LoggerFactory.getLogger(Verify.class);
    private static final List<String> APP_JVM = List.of("-Xmx1g", "-XX:+UseG1GC", "-XX:ActiveProcessorCount=2");

    private Verify() {
    }

    static int run(Path problem, boolean fill, Language language) throws Exception {
        Map<String, Object> meta = Json.parseObject(Files.readString(problem.resolve("meta.json")));
        if (ProjectJudge.KIND.equals(meta.get("kind"))) return ProjectVerify.run(problem, meta, language);
        Map<String, Object> testsJson = Json.parseObject(Files.readString(problem.resolve("tests.json")));
        Path job = stage(problem, JobSpecs.of(meta, JobSpecs.labelled(testsJson), "verify", true), language,
                language.reference(problem));
        Map<String, Object> result = Judge.run(job).result();
        boolean ok = report(label(problem, language), result);
        if (ok && fill && language == Language.JAVA) fill(problem, testsJson, Jobs.maps(result.get("tests")));
        return ok && approaches(problem, meta, language) ? 0 : 1;
    }

    static int check(Path problem, Path solution) throws Exception {
        Map<String, Object> result = judgeAgainst(problem, solution, Language.ofFile(solution));
        for (Map<String, Object> t : Jobs.maps(result.get("tests"))) {
            log.info("{}: {} {} ms", t.get("label"), t.get("status"), t.get("timeMs"));
        }
        log.info("{} against {}: {} {}", solution.getFileName(), problem.getFileName(), result.get("status"),
                result.getOrDefault("message", ""));
        return "accepted".equals(result.get("status")) ? 0 : 1;
    }

    static String label(Path problem, Language language) {
        String name = problem.getFileName().toString();
        return language == Language.JAVA ? name : name + " [" + language.id() + "]";
    }

    private static Map<String, Object> judgeAgainst(Path problem, Path solution, Language language) throws Exception {
        Map<String, Object> meta = Json.parseObject(Files.readString(problem.resolve("meta.json")));
        Map<String, Object> testsJson = Json.parseObject(Files.readString(problem.resolve("tests.json")));
        Path job = stage(problem, JobSpecs.of(meta, JobSpecs.labelled(testsJson), "submit", false), language, solution);
        return judgeLikeTheApp(job);
    }

    private static Map<String, Object> judgeLikeTheApp(Path job) throws Exception {
        Path java = Path.of(System.getProperty("java.home"), "bin", "java");
        Path classpath = Path.of(Verify.class.getProtectionDomain().getCodeSource().getLocation().toURI());
        List<String> command = new ArrayList<>(List.of(java.toString()));
        command.addAll(APP_JVM);
        command.addAll(List.of("-cp", classpath.toString(), Main.class.getName(), "judge", job.toString()));
        Process process = new ProcessBuilder(command).redirectErrorStream(true)
                .redirectOutput(job.resolve("runner.log").toFile()).start();
        if (!process.waitFor(10, TimeUnit.MINUTES)) {
            process.destroyForcibly();
            throw new RunnerException("The judge did not finish in " + job);
        }
        Path result = job.resolve("result.json");
        if (!Files.exists(result)) throw new RunnerException("The judge wrote no result in " + job + ", see runner.log");
        return Json.parseObject(Files.readString(result));
    }

    private static boolean approaches(Path problem, Map<String, Object> meta, Language language) throws Exception {
        boolean ok = true;
        for (Map<String, Object> approach : Jobs.maps(meta.get("approaches"))) {
            ok &= approach(problem, approach, language);
        }
        return ok;
    }

    private static boolean approach(Path problem, Map<String, Object> approach, Language language) throws Exception {
        String id = Jobs.text(approach.get("id"), "");
        String name = label(problem, language) + "/" + id;
        Path solution = problem.resolve("approaches").resolve(id).resolve(language.userFile());
        boolean valid = id.matches("[a-z0-9-]+");
        if (language != Language.JAVA && valid && !Files.exists(solution)) return true;
        if (!valid || !Files.isRegularFile(solution)) {
            log.error("{}: approaches/{}/{} is missing", problem.getFileName(), id, language.userFile());
            return false;
        }
        Claim claim = Claim.of(approach);
        if (claim == null) {
            log.error("{}: \"tle\" and \"oom\" can't both be true", name);
            return false;
        }
        Map<String, Object> result = judgeAgainst(problem, solution, language);
        boolean ok = claim.holds(result, language);
        if (ok) log.info("{}: {}, as its verdict says", name, claim.outcome);
        else log.error("{}: expected {}, got {} {}", name, claim.expected, result.get("status"), lastError(result));
        return ok;
    }

    private static String lastError(Map<String, Object> result) {
        List<Map<String, Object>> tests = Jobs.maps(result.get("tests"));
        Object error = tests.isEmpty() ? result.get("message") : tests.getLast().get("error");
        return Jobs.text(error, "");
    }

    private enum Claim {
        ACCEPTED("accepted", "accepted", null, false),
        TIME_LIMIT("correct but times out on large input", "a time-out after correct answers", "time_limit", false),
        OUT_OF_MEMORY("correct but runs out of memory on large input", "an out-of-memory error after correct answers",
                "runtime_error", true);

        private final String outcome;
        private final String expected;
        private final String failure;
        private final boolean memory;

        Claim(String outcome, String expected, String failure, boolean memory) {
            this.outcome = outcome;
            this.expected = expected;
            this.failure = failure;
            this.memory = memory;
        }

        static Claim of(Map<String, Object> approach) {
            boolean tle = Boolean.TRUE.equals(approach.get("tle"));
            boolean oom = Boolean.TRUE.equals(approach.get("oom"));
            if (tle && oom) return null;
            return tle ? TIME_LIMIT : oom ? OUT_OF_MEMORY : ACCEPTED;
        }

        boolean holds(Map<String, Object> result, Language language) {
            if (failure == null) return "accepted".equals(result.get("status"));
            List<Map<String, Object>> tests = Jobs.maps(result.get("tests"));
            if (!failure.equals(result.get("status")) || tests.isEmpty()) return false;
            Map<String, Object> last = tests.getLast();
            boolean earlierPassed = tests.subList(0, tests.size() - 1).stream().allMatch(t -> "passed".equals(t.get("status")));
            return earlierPassed && failure.equals(last.get("status"))
                    && !Jobs.text(last.get("label"), "").startsWith("Example")
                    && (!memory || Jobs.text(last.get("error"), "").contains(language.memoryError()));
        }
    }

    private static Path stage(Path problem, Map<String, Object> spec, Language language, Path solution) throws IOException {
        if (!Files.isRegularFile(solution)) throw new RunnerException(problem.getFileName() + " has no " + solution.getFileName());
        Path job = Files.createTempDirectory("trace-verify-");
        if (language != Language.JAVA) spec.put("language", language.id());
        copy(solution, job.resolve("user").resolve(language.userFile()));
        copy(problem.resolve("Solution.java"), job.resolve("ref/Solution.java"));
        for (String helper : List.of("Generator.java", "Checker.java")) {
            if (Files.exists(problem.resolve(helper))) copy(problem.resolve(helper), job.resolve("ref/" + helper));
        }
        Jobs.write(job.resolve("job.json"), spec);
        return job;
    }

    private static void copy(Path from, Path to) throws IOException {
        Files.createDirectories(to.getParent());
        Files.copy(from, to);
    }

    private static boolean report(String name, Map<String, Object> result) {
        String status = Jobs.text(result.get("status"), "unknown");
        if (!result.containsKey("tests")) {
            log.error("{}: {} - {}", name, status, result.get("message"));
            return false;
        }
        List<Map<String, Object>> tests = Jobs.maps(result.get("tests"));
        tests.stream().filter(t -> !"passed".equals(t.get("status"))).forEach(t -> log.error(
                "{}: {} {} expected={} actual={} {}", name, t.get("label"), t.get("status"),
                Json.write(t.get("expected")), Json.write(t.get("actual")), t.getOrDefault("error", "")));
        double slowest = tests.stream().mapToDouble(t -> Jobs.decimal(t.get("timeMs"))).max().orElse(0);
        log.info("{}: {} ({}/{} tests, slowest {} ms)", name, status, result.get("passed"), result.get("total"), slowest);
        return status.equals("accepted");
    }

    private static void fill(Path problem, Map<String, Object> testsJson, List<Map<String, Object>> reports) throws IOException {
        int examples = Jobs.list(testsJson.get("examples")).size();
        List<Map<String, Object>> hidden = Jobs.maps(testsJson.get("hidden"));
        int filled = 0;
        for (int k = 0; k < hidden.size(); k++) {
            if (hidden.get(k).containsKey("expected")) continue;
            hidden.get(k).put("expected", reports.get(examples + k).get("expected"));
            filled++;
        }
        if (filled > 0) Files.writeString(problem.resolve("tests.json"), Json.writePretty(testsJson));
        log.info("{}: filled expected output for {} hidden tests", problem.getFileName(), filled);
    }
}
