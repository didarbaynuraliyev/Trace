package dev.trace.runner;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class TypeScriptToolchain implements Toolchain {
    static final TypeScriptToolchain INSTANCE = new TypeScriptToolchain();
    static final String COMPILER = "/opt/trace/typescript/tsc";
    static final long HEAP_LIMIT_MB = 1024;
    static final long STACK_LIMIT_MB = 256;
    private static final String EXECUTABLE = "node";
    private static final List<String> FILES = List.of("harness.js", "projects.js", "common.js", "trace.d.ts",
            "testing.d.ts", "ListNode.d.ts", "TreeNode.d.ts", "RandomNode.d.ts", "GraphNode.d.ts");

    private TypeScriptToolchain() {
    }

    static boolean installed() {
        return Files.isExecutable(Path.of(COMPILER));
    }

    @Override
    public ProcessBuilder harness(Path job) throws IOException {
        return process(job, "harness.js", List.of());
    }

    @Override
    public ProcessBuilder projects(Path job, String config) throws IOException {
        return process(job, "projects.js", List.of(config));
    }

    @Override
    public Map<String, Object> limits() {
        return Map.of("heapLimitMb", HEAP_LIMIT_MB, "stackLimitMb", STACK_LIMIT_MB, "tsc", COMPILER);
    }

    private static ProcessBuilder process(Path job, String script, List<String> args) throws IOException {
        Path folder = install(job.resolve("work/harness/typescript"));
        List<String> command = new ArrayList<>(List.of(EXECUTABLE, "--enable-source-maps", folder.resolve(script).toString()));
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
        env.put("TZ", "UTC");
        return env;
    }

    private static Path install(Path folder) throws IOException {
        Files.createDirectories(folder);
        for (String name : FILES) {
            Path target = folder.resolve(name);
            if (Files.exists(target)) continue;
            try (InputStream in = TypeScriptToolchain.class.getResourceAsStream("/harness/typescript/" + name)) {
                if (in == null) throw new RunnerException("The runner jar has no harness/typescript/" + name);
                Files.copy(in, target);
            }
        }
        return folder;
    }
}
