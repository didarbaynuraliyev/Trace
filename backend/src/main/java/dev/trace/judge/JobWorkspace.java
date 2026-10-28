package dev.trace.judge;

import dev.trace.common.RunnerFailureException;
import dev.trace.config.TraceProperties;
import dev.trace.content.ProblemContent;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.FileSystemUtils;
import tools.jackson.databind.ObjectMapper;

@Slf4j
@Component
@RequiredArgsConstructor
public class JobWorkspace {
    private static final int LOG_TAIL_LINES = 15;

    private final TraceProperties properties;
    private final ObjectMapper mapper;

    public Path create(ProblemContent problem, String code, Map<String, Object> spec) {
        try {
            Path job = Files.createDirectories(properties.jobsDir().resolve(UUID.randomUUID().toString()));
            Files.createDirectories(job.resolve("user"));
            Files.createDirectories(job.resolve("ref"));
            Files.writeString(job.resolve("user/Solution.java"), code);
            Files.copy(problem.referenceFile(), job.resolve("ref/Solution.java"));
            for (String helper : List.of("Generator.java", "Checker.java")) {
                Path source = problem.directory().resolve(helper);
                if (Files.exists(source)) Files.copy(source, job.resolve("ref").resolve(helper));
            }
            Files.writeString(job.resolve("job.json"), mapper.writeValueAsString(spec));
            return job;
        } catch (IOException e) {
            throw new RunnerFailureException("Cannot prepare the job directory", e);
        }
    }

    public <T> T result(Path job, Class<T> type) {
        Path file = job.resolve("result.json");
        try {
            if (!Files.exists(file)) throw new RunnerFailureException("The runner produced no result. " + logTail(job));
            return mapper.readValue(Files.readString(file), type);
        } catch (IOException e) {
            throw new RunnerFailureException("Cannot read the runner result", e);
        }
    }

    public void delete(Path job) {
        try {
            FileSystemUtils.deleteRecursively(job);
        } catch (IOException e) {
            log.warn("Could not delete job directory {}", job, e);
        }
    }

    private static String logTail(Path job) throws IOException {
        Path log = job.resolve("runner.log");
        if (!Files.exists(log)) return "";
        List<String> lines = Files.readAllLines(log);
        return String.join("\n", lines.subList(Math.max(0, lines.size() - LOG_TAIL_LINES), lines.size()));
    }
}
