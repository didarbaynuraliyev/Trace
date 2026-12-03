package dev.trace.config;

import java.nio.file.Path;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "trace")
public record TraceProperties(@DefaultValue(".") String home, @DefaultValue Runner runner) {

    public record Runner(
            @DefaultValue("docker") RunnerMode mode,
            @DefaultValue("trace-runner") String image,
            @DefaultValue("30s") Duration judgeTimeout,
            @DefaultValue("45s") Duration traceTimeout,
            @DefaultValue("2") int maxParallel,
            @DefaultValue("20") int runsPerMinute) {
    }

    public Path root() {
        return Path.of(home).toAbsolutePath().normalize();
    }

    public Path contentDir() {
        return root().resolve("content");
    }

    public Path dataDir() {
        return root().resolve("data");
    }

    public Path jobsDir() {
        return dataDir().resolve("jobs");
    }

    public Path runnerJar() {
        return root().resolve("runner/build/libs/runner.jar");
    }

    public Path frontendDir() {
        return root().resolve("frontend/dist");
    }
}
