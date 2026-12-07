package dev.trace.runner;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class CSharpToolchain implements Toolchain {
    static final CSharpToolchain INSTANCE = new CSharpToolchain();
    static final long HEAP_LIMIT_BYTES = 1L << 30;
    static final long STACK_BYTES = 256L << 20;
    static final String HOME_VARIABLE = "TRACE_CSHARP_HOME";
    private static final String DEFAULT_HOME = "/opt/trace/csharp";
    private static final String HOST = "TraceHarness.dll";
    private static final String EXECUTABLE = "dotnet";

    private CSharpToolchain() {
    }

    static Path home() {
        return Path.of(System.getenv().getOrDefault(HOME_VARIABLE, DEFAULT_HOME));
    }

    static boolean installed() {
        return Files.isRegularFile(home().resolve(HOST));
    }

    @Override
    public ProcessBuilder harness(Path job) {
        return process(job, List.of("harness"));
    }

    @Override
    public ProcessBuilder projects(Path job, String config) {
        return process(job, List.of("projects", config));
    }

    @Override
    public Map<String, Object> limits() {
        return Map.of("stackBytes", STACK_BYTES);
    }

    private static ProcessBuilder process(Path job, List<String> args) {
        if (!installed()) throw new RunnerException("The C# harness is not installed at " + home());
        List<String> command = new ArrayList<>(List.of(EXECUTABLE, home().resolve(HOST).toString()));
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
        env.put("TMPDIR", System.getProperty("java.io.tmpdir"));
        env.put("LANG", "C.UTF-8");
        env.put("DOTNET_ROOT", System.getenv().getOrDefault("DOTNET_ROOT", "/usr/share/dotnet"));
        env.put("DOTNET_CLI_TELEMETRY_OPTOUT", "1");
        env.put("DOTNET_NOLOGO", "1");
        env.put("DOTNET_EnableDiagnostics", "0");
        env.put("DOTNET_SYSTEM_GLOBALIZATION_INVARIANT", "1");
        env.put("DOTNET_GCHeapHardLimit", "0x" + Long.toHexString(HEAP_LIMIT_BYTES));
        return env;
    }
}
