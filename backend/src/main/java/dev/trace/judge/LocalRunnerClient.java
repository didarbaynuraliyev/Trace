package dev.trace.judge;

import dev.trace.config.TraceProperties;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class LocalRunnerClient implements RunnerClient {
    private final TraceProperties properties;

    @Override
    public String name() {
        return "local JDK " + Runtime.version().feature();
    }

    @Override
    public boolean isAvailable() {
        return Files.isRegularFile(properties.runnerJar());
    }

    @Override
    public void execute(String command, Path job, Duration timeout) {
        Path java = Path.of(System.getProperty("java.home"), "bin", "java");
        ProcessBuilder builder = new ProcessBuilder(java.toString(), "-Xmx1g", "-XX:+UseG1GC", "-XX:ActiveProcessorCount=2",
                "-jar", properties.runnerJar().toString(), command, job.toString())
                .redirectErrorStream(true)
                .redirectOutput(job.resolve("runner.log").toFile());
        Processes.run(builder, timeout);
    }
}
