package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

final class Verify {
    private static final Logger log = LoggerFactory.getLogger(Verify.class);

    private Verify() {
    }

    static int run(Path problem, boolean fill) throws Exception {
        Map<String, Object> meta = Json.parseObject(Files.readString(problem.resolve("meta.json")));
        Map<String, Object> testsJson = Json.parseObject(Files.readString(problem.resolve("tests.json")));
        Path job = stage(problem, JobSpecs.of(meta, JobSpecs.labelled(testsJson), "verify", true));
        Map<String, Object> result = Judge.run(job).result();
        boolean ok = report(problem.getFileName().toString(), result);
        if (ok && fill) fill(problem, testsJson, Jobs.maps(result.get("tests")));
        return ok ? 0 : 1;
    }

    static int check(Path problem, Path solution) throws Exception {
        Map<String, Object> meta = Json.parseObject(Files.readString(problem.resolve("meta.json")));
        Map<String, Object> testsJson = Json.parseObject(Files.readString(problem.resolve("tests.json")));
        Path job = stage(problem, JobSpecs.of(meta, JobSpecs.labelled(testsJson), "submit", false));
        Files.copy(solution, job.resolve("user/Solution.java"), StandardCopyOption.REPLACE_EXISTING);
        Map<String, Object> result = Judge.run(job).result();
        for (Map<String, Object> t : Jobs.maps(result.get("tests"))) {
            log.info("{}: {} {} ms", t.get("label"), t.get("status"), t.get("timeMs"));
        }
        log.info("{} against {}: {} {}", solution.getFileName(), problem.getFileName(), result.get("status"),
                result.getOrDefault("message", ""));
        return "accepted".equals(result.get("status")) ? 0 : 1;
    }

    private static Path stage(Path problem, Map<String, Object> spec) throws IOException {
        Path job = Files.createTempDirectory("trace-verify-");
        copy(problem.resolve("Solution.java"), job.resolve("user/Solution.java"));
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
