package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

final class ProjectVerify {
    private static final Logger log = LoggerFactory.getLogger(ProjectVerify.class);
    static final String STARTER = "starter";
    static final String SOLUTION = "solution";

    private ProjectVerify() {
    }

    static int run(Path problem, Map<String, Object> meta) throws Exception {
        String name = problem.getFileName().toString();
        if (!filesMatch(problem, name)) return 1;
        boolean solved = solutionPasses(name, judge(problem, meta, SOLUTION));
        boolean open = starterFails(name, judge(problem, meta, STARTER));
        return solved && open ? 0 : 1;
    }

    private static boolean filesMatch(Path problem, String name) throws IOException {
        Set<String> starter = names(problem.resolve(STARTER));
        Set<String> tests = names(problem.resolve(ProjectFiles.TESTS));
        Set<String> hidden = names(problem.resolve(ProjectFiles.HIDDEN));
        boolean ok = !starter.isEmpty() && starter.equals(names(problem.resolve(SOLUTION)));
        if (!ok) log.error("{}: starter/ and solution/ must hold the same files, got {} and {}", name, starter,
                names(problem.resolve(SOLUTION)));
        Set<String> all = new HashSet<>();
        int count = 0;
        for (Set<String> folder : List.of(starter, tests, hidden)) {
            all.addAll(folder);
            count += folder.size();
        }
        boolean unique = all.size() == count;
        if (!unique) log.error("{}: a file name appears in more than one of starter/, tests/ and hidden/", name);
        return ok && unique;
    }

    private static Map<String, Object> judge(Path problem, Map<String, Object> meta, String source) throws Exception {
        Path job = Files.createTempDirectory("trace-verify-");
        copyFolder(problem.resolve(source), job.resolve(ProjectFiles.USER));
        copyFolder(problem.resolve(ProjectFiles.TESTS), job.resolve(ProjectFiles.TESTS));
        copyFolder(problem.resolve(ProjectFiles.HIDDEN), job.resolve(ProjectFiles.HIDDEN));
        Map<String, Object> spec = new LinkedHashMap<>();
        spec.put("kind", ProjectJudge.KIND);
        spec.put("mode", "verify");
        if (meta.containsKey("timeLimitMs")) spec.put("timeLimitMs", meta.get("timeLimitMs"));
        Jobs.write(job.resolve("job.json"), spec);
        return Judge.run(job).result();
    }

    private static boolean solutionPasses(String name, Map<String, Object> result) {
        List<Map<String, Object>> tests = Jobs.maps(result.get("tests"));
        tests.stream().filter(t -> !"passed".equals(t.get("status"))).forEach(t -> log.error("{}: solution {} / {}: {} {} {}:{}",
                name, t.get("group"), t.get("label"), t.get("status"), t.getOrDefault("error", ""),
                t.getOrDefault("errorFile", "-"), t.getOrDefault("errorLine", "-")));
        double slowest = tests.stream().mapToDouble(t -> Jobs.decimal(t.get("timeMs"))).max().orElse(0);
        boolean ok = "accepted".equals(result.get("status")) && !tests.isEmpty()
                && tests.stream().allMatch(t -> "passed".equals(t.get("status")));
        if (ok) log.info("{}: solution accepted ({}/{} tests, slowest {} ms)", name, result.get("passed"), result.get("total"), slowest);
        else log.error("{}: solution {} {}", name, result.get("status"), result.getOrDefault("message", ""));
        return ok;
    }

    private static boolean starterFails(String name, Map<String, Object> result) {
        Object status = result.get("status");
        boolean ok = result.containsKey("tests") && !"accepted".equals(status);
        if (ok) log.info("{}: starter compiles and is open ({}/{} tests pass)", name, result.get("passed"), result.get("total"));
        else log.error("{}: the starter must compile and fail some tests, got {} {}", name, status,
                Json.write(result.getOrDefault("compileErrors", result.getOrDefault("message", ""))));
        return ok;
    }

    private static void copyFolder(Path from, Path to) throws IOException {
        Files.createDirectories(to);
        for (Path file : Workspace.javaFiles(from)) Files.copy(file, to.resolve(file.getFileName().toString()));
    }

    private static Set<String> names(Path folder) throws IOException {
        Set<String> names = new HashSet<>();
        for (Path file : Workspace.javaFiles(folder)) names.add(file.getFileName().toString());
        return names;
    }
}
