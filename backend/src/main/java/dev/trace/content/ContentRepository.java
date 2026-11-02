package dev.trace.content;

import dev.trace.common.ContentException;
import dev.trace.common.ResourceNotFoundException;
import dev.trace.config.TraceProperties;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Repository
@RequiredArgsConstructor
public class ContentRepository {
    private static final TypeReference<List<Hint>> HINTS = new TypeReference<>() {
    };

    private final TraceProperties properties;
    private final ObjectMapper mapper;

    public RoadmapFile roadmap() {
        return read(properties.contentDir().resolve("roadmap.json"), RoadmapFile.class);
    }

    public boolean isAvailable(String slug) {
        Path dir = problemDir(slug);
        return Files.isRegularFile(dir.resolve("meta.json")) && Files.isRegularFile(dir.resolve("Solution.java"));
    }

    public int approachCount(String slug) {
        if (!isAvailable(slug)) return 0;
        ProblemMeta meta = read(problemDir(slug).resolve("meta.json"), ProblemMeta.class);
        return meta.approaches() == null ? 1 : meta.approaches().size() + 1;
    }

    public ProblemContent load(String slug) {
        RoadmapFile roadmap = roadmap();
        int number = 0;
        for (RoadmapFile.Category category : roadmap.categories()) {
            for (RoadmapFile.Entry entry : category.problems()) {
                number++;
                if (entry.slug().equals(slug) && isAvailable(slug)) return load(number, entry, category);
            }
        }
        throw new ResourceNotFoundException("Problem " + slug + " is not available yet");
    }

    private ProblemContent load(int number, RoadmapFile.Entry entry, RoadmapFile.Category category) {
        Path dir = problemDir(entry.slug());
        ProblemMeta meta = read(dir.resolve("meta.json"), ProblemMeta.class);
        return new ProblemContent(
                number,
                entry,
                category,
                meta,
                read(dir.resolve("tests.json"), TestsFile.class),
                text(dir.resolve("problem.md")),
                text(dir.resolve("solution.md")),
                Files.exists(dir.resolve("hints.json")) ? hints(dir.resolve("hints.json")) : List.of(),
                text(dir.resolve("Solution.java")),
                approaches(dir, meta),
                dir);
    }

    private List<ApproachContent> approaches(Path dir, ProblemMeta meta) {
        if (meta.approaches() == null) return List.of();
        return meta.approaches().stream().map(approach -> {
            if (approach.id() == null || !approach.id().matches("[a-z0-9-]+")) {
                throw new ContentException("Invalid approach id in " + dir.resolve("meta.json"), null);
            }
            Path folder = dir.resolve("approaches").resolve(approach.id());
            return new ApproachContent(approach, text(folder.resolve("Solution.java")), text(folder.resolve("explanation.md")));
        }).toList();
    }

    private Path problemDir(String slug) {
        if (!slug.matches("[a-z0-9-]+")) throw new ResourceNotFoundException("Unknown problem " + slug);
        return properties.contentDir().resolve("problems").resolve(slug);
    }

    private <T> T read(Path file, Class<T> type) {
        try {
            return mapper.readValue(Files.readString(file), type);
        } catch (IOException | RuntimeException e) {
            throw new ContentException("Cannot read " + file, e);
        }
    }

    private List<Hint> hints(Path file) {
        try {
            return mapper.readValue(Files.readString(file), HINTS);
        } catch (IOException | RuntimeException e) {
            throw new ContentException("Cannot read " + file, e);
        }
    }

    private String text(Path file) {
        try {
            return Files.exists(file) ? Files.readString(file) : "";
        } catch (IOException e) {
            throw new ContentException("Cannot read " + file, e);
        }
    }
}
