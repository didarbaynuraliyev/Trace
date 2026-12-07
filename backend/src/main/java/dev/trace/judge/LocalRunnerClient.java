package dev.trace.judge;

import dev.trace.common.LanguageNotSupportedException;
import dev.trace.config.TraceProperties;
import dev.trace.content.Language;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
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
    public List<Language> languages() {
        return List.of(Language.JAVA);
    }

    @Override
    public boolean isAvailable(Language language) {
        return Files.isRegularFile(properties.runnerJar());
    }

    @Override
    public String execute(String command, Path job, Duration timeout, Language language) {
        if (language != Language.JAVA) {
            throw new LanguageNotSupportedException("Code runs on this computer (TRACE_RUNNER=local), which runs only Java. "
                    + "Start Trace with the Docker sandbox to run " + language.label() + ".");
        }
        Path java = Path.of(System.getProperty("java.home"), "bin", "java");
        ProcessBuilder builder = new ProcessBuilder(java.toString(), "-Xmx1g", "-XX:+UseG1GC", "-XX:ActiveProcessorCount=2",
                "-jar", properties.runnerJar().toString(), command, job.toString());
        return Processes.run(builder, timeout, () -> { }).output();
    }
}
