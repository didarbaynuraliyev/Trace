package dev.trace.judge;

import dev.trace.common.RunnerFailureException;
import dev.trace.config.TraceProperties;
import dev.trace.content.Language;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFileAttributeView;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DockerRunnerClient implements RunnerClient {
    static final String LABEL = "trace.job";
    static final String SANDBOX_USER = "10001:10001";
    static final long FILE_LIMIT_BYTES = 64L << 20;
    private static final String NAME_PREFIX = "trace-job-";
    private static final Duration PROBE_TIMEOUT = Duration.ofSeconds(5);
    private static final Duration CLEANUP_TIMEOUT = Duration.ofSeconds(20);

    private final TraceProperties properties;

    @Override
    public String name() {
        return "docker sandbox";
    }

    @Override
    public List<Language> languages() {
        return List.of(Language.values());
    }

    @Override
    public boolean isAvailable(Language language) {
        return Processes.succeeds(List.of("docker", "image", "inspect", image(language)), PROBE_TIMEOUT);
    }

    @Override
    public String execute(String command, Path job, Duration timeout, Language language) {
        prepare(job);
        String container = NAME_PREFIX + job.getFileName();
        ProcessBuilder builder = new ProcessBuilder(command(image(language), container, command, job));
        return Processes.run(builder, timeout, () -> remove(List.of(container))).output();
    }

    public String image(Language language) {
        return image(properties.runner().image(), language);
    }

    public void removeLeftovers() {
        try {
            String listing = Processes.run(List.of("docker", "ps", "--all", "--quiet", "--filter", "label=" + LABEL), CLEANUP_TIMEOUT).output();
            List<String> containers = listing.lines().map(String::strip).filter(id -> !id.isEmpty()).toList();
            if (containers.isEmpty()) return;
            log.warn("Removing {} sandbox containers left from an earlier run", containers.size());
            remove(containers);
        } catch (RunnerFailureException e) {
            log.warn("Could not look for leftover sandbox containers", e);
        }
    }

    static String image(String base, Language language) {
        return language == Language.JAVA ? base : base + "-" + language.id();
    }

    static List<String> command(String image, String container, String command, Path job) {
        String dir = job.toAbsolutePath().toString();
        return List.of("docker", "run", "--rm", "--name", container, "--label", LABEL,
                "--network", "none", "--user", SANDBOX_USER,
                "--memory", "1536m", "--memory-swap", "1536m", "--cpus", "2", "--pids-limit", "256",
                "--ulimit", "fsize=" + FILE_LIMIT_BYTES,
                "--read-only", "--tmpfs", "/tmp:rw,exec,size=128m,mode=1777", "--tmpfs", "/job/work:rw,size=256m,mode=1777",
                "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--log-driver", "none",
                "-v", dir + ":/job:ro", "-v", dir + "/result.json:/job/result.json",
                "--pull", "never", image, command, "/job");
    }

    private static void prepare(Path job) {
        try {
            Files.createDirectories(job.resolve("work"));
            Path result = Files.createFile(job.resolve("result.json"));
            if (Files.getFileStore(result).supportsFileAttributeView(PosixFileAttributeView.class)) {
                Files.setPosixFilePermissions(result, PosixFilePermissions.fromString("rw-rw-rw-"));
            }
        } catch (IOException e) {
            throw new RunnerFailureException("Cannot prepare the job directory", e);
        }
    }

    private void remove(List<String> containers) {
        List<String> command = new ArrayList<>(List.of("docker", "rm", "--force"));
        command.addAll(containers);
        try {
            Processes.run(command, CLEANUP_TIMEOUT);
        } catch (RunnerFailureException e) {
            log.error("Could not remove sandbox containers {}", containers, e);
        }
    }
}
