package dev.trace.runner;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class PythonToolchain implements Toolchain {
    static final PythonToolchain INSTANCE = new PythonToolchain();
    static final long DATA_LIMIT_BYTES = 1L << 30;
    static final long STACK_BYTES = 256L << 20;
    private static final String EXECUTABLE = "python3";
    private static final List<String> SCRIPTS = List.of("harness.py", "projects.py", "pytest.ini");

    private PythonToolchain() {
    }

    @Override
    public ProcessBuilder harness(Path job) throws IOException {
        return process(job, "harness.py", List.of());
    }

    @Override
    public ProcessBuilder projects(Path job, String config) throws IOException {
        return process(job, "projects.py", List.of(config));
    }

    @Override
    public Map<String, Object> limits() {
        return Map.of("dataLimitBytes", DATA_LIMIT_BYTES, "stackBytes", STACK_BYTES);
    }

    private static ProcessBuilder process(Path job, String script, List<String> args) throws IOException {
        Path folder = install(job.resolve("work/harness/python"));
        List<String> command = new ArrayList<>(List.of(EXECUTABLE, "-B", "-s", "-X", "utf8", folder.resolve(script).toString()));
        command.addAll(args);
        ProcessBuilder builder = new ProcessBuilder(command).directory(job.toFile());
        builder.environment().clear();
        builder.environment().putAll(environment());
        return builder;
    }

    private static Map<String, String> environment() {
        Map<String, String> env = new LinkedHashMap<>();
        env.put("PATH", System.getenv().getOrDefault("PATH", "/usr/local/bin:/usr/bin:/bin"));
        env.put("HOME", System.getProperty("java.io.tmpdir"));
        env.put("LANG", "C.UTF-8");
        env.put("PYTHONHASHSEED", "0");
        env.put("PYTHONDONTWRITEBYTECODE", "1");
        return env;
    }

    private static Path install(Path folder) throws IOException {
        Files.createDirectories(folder);
        for (String name : SCRIPTS) {
            Path target = folder.resolve(name);
            if (Files.exists(target)) continue;
            try (InputStream in = PythonToolchain.class.getResourceAsStream("/harness/python/" + name)) {
                if (in == null) throw new RunnerException("The runner jar has no harness/python/" + name);
                Files.copy(in, target);
            }
        }
        return folder;
    }
}
