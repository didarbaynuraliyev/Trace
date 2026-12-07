package dev.trace.judge;

import dev.trace.common.RunnerFailureException;
import dev.trace.config.TraceProperties;
import dev.trace.content.Language;
import dev.trace.content.ProblemContent;
import dev.trace.content.ProjectContent;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;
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
            Files.writeString(job.resolve("user").resolve(problem.language().fileName()), code);
            Files.copy(problem.referenceFile(), job.resolve("ref").resolve(Language.JAVA.fileName()));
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

    public Path createProject(ProblemContent problem, Map<String, String> files, Map<String, Object> spec, boolean hidden) {
        try {
            Path job = Files.createDirectories(properties.jobsDir().resolve(UUID.randomUUID().toString()));
            Path user = Files.createDirectories(job.resolve("user"));
            for (Map.Entry<String, String> file : files.entrySet()) Files.writeString(user.resolve(file.getKey()), file.getValue());
            copySources(problem.projectRoot().resolve(ProjectContent.TESTS), job.resolve("tests"), problem.language());
            if (hidden) copySources(problem.projectRoot().resolve(ProjectContent.HIDDEN), job.resolve("hidden"), problem.language());
            Files.writeString(job.resolve("job.json"), mapper.writeValueAsString(spec));
            return job;
        } catch (IOException e) {
            throw new RunnerFailureException("Cannot prepare the job directory", e);
        }
    }

    private static void copySources(Path from, Path to, Language language) throws IOException {
        Files.createDirectories(to);
        if (!Files.isDirectory(from)) return;
        try (Stream<Path> files = Files.list(from)) {
            for (Path file : files.filter(f -> language.isSourceFile(f.getFileName().toString())).toList()) {
                Files.copy(file, to.resolve(file.getFileName().toString()));
            }
        }
    }

    public <T> T result(Path job, Class<T> type, String output) {
        Path file = job.resolve("result.json");
        try {
            if (!Files.exists(file) || Files.size(file) == 0) {
                throw new RunnerFailureException("The runner produced no result. " + lastLines(output));
            }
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

    static String lastLines(String output) {
        List<String> lines = output.lines().toList();
        return String.join("\n", lines.subList(Math.max(0, lines.size() - LOG_TAIL_LINES), lines.size()));
    }
}
