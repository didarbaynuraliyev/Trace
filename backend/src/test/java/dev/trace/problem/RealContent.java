package dev.trace.problem;

import dev.trace.content.ProblemMeta;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

final class RealContent {
    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private RealContent() {
    }

    static List<ProblemMeta> metas() {
        try (Stream<Path> problems = Files.list(problemsDir())) {
            return problems.map(dir -> dir.resolve("meta.json")).filter(Files::isRegularFile).map(RealContent::read).toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static Path problemsDir() {
        Path fromBackend = Path.of("..", "content", "problems");
        return Files.isDirectory(fromBackend) ? fromBackend : Path.of("content", "problems");
    }

    private static ProblemMeta read(Path file) {
        try {
            return MAPPER.readValue(Files.readString(file), ProblemMeta.class);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
