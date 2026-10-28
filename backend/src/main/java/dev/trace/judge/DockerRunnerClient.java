package dev.trace.judge;

import dev.trace.config.TraceProperties;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DockerRunnerClient implements RunnerClient {
    private static final Duration PROBE_TIMEOUT = Duration.ofSeconds(5);

    private final TraceProperties properties;

    @Override
    public String name() {
        return "docker sandbox";
    }

    @Override
    public boolean isAvailable() {
        return Processes.succeeds(List.of("docker", "image", "inspect", properties.runner().image()), PROBE_TIMEOUT);
    }

    @Override
    public void execute(String command, Path job, Duration timeout) {
        ProcessBuilder builder = new ProcessBuilder(
                "docker", "run", "--rm",
                "--network", "none",
                "--memory", "1536m", "--cpus", "2", "--pids-limit", "256",
                "--read-only", "--tmpfs", "/tmp:rw,exec,size=128m",
                "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
                "-v", job.toAbsolutePath() + ":/job",
                properties.runner().image(), command, "/job")
                .redirectErrorStream(true)
                .redirectOutput(job.resolve("runner.log").toFile());
        Processes.run(builder, timeout);
    }
}
