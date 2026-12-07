package dev.trace.content;

import dev.trace.common.ContentException;
import dev.trace.common.LanguageNotOfferedException;
import dev.trace.common.ResourceNotFoundException;
import dev.trace.config.TraceProperties;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

@Repository
@RequiredArgsConstructor
public class ContentRepository {
    private static final TypeReference<List<Hint>> HINTS = new TypeReference<>() {
    };
    private static final TestsFile NO_TESTS = new TestsFile(List.of(), List.of());

    private final TraceProperties properties;
    private final ObjectMapper mapper;

    public RoadmapFile roadmap() {
        return read(properties.contentDir().resolve("roadmap.json"), RoadmapFile.class);
    }

    public boolean isAvailable(String slug) {
        Path dir = problemDir(slug);
        return Files.isRegularFile(dir.resolve("meta.json"))
                && (Files.isRegularFile(dir.resolve(Language.JAVA.fileName())) || Files.isDirectory(dir.resolve(ProjectContent.STARTER)));
    }

    public List<Language> languages(String slug) {
        if (!isAvailable(slug)) return List.of();
        Path dir = problemDir(slug);
        boolean project = Files.isDirectory(dir.resolve(ProjectContent.STARTER));
        return Arrays.stream(Language.values()).filter(language -> offers(dir, language, project)).toList();
    }

    public boolean offers(String slug, Language language) {
        return language == Language.JAVA || languages(slug).contains(language);
    }

    public Optional<ProblemMeta> meta(String slug) {
        if (!isAvailable(slug)) return Optional.empty();
        return Optional.of(read(problemDir(slug).resolve("meta.json"), ProblemMeta.class));
    }

    public ProblemContent load(String slug, Language language) {
        RoadmapFile roadmap = roadmap();
        int number = 0;
        for (RoadmapFile.Category category : roadmap.categories()) {
            for (RoadmapFile.Entry entry : category.problems()) {
                number++;
                if (entry.slug().equals(slug) && isAvailable(slug)) return load(number, entry, category, language);
            }
        }
        throw new ResourceNotFoundException("Problem " + slug + " is not available yet");
    }

    private ProblemContent load(int number, RoadmapFile.Entry entry, RoadmapFile.Category category, Language language) {
        List<Language> languages = languages(entry.slug());
        if (!languages.contains(language)) throw new LanguageNotOfferedException(language.label());
        Path dir = problemDir(entry.slug());
        ProblemMeta meta = read(dir.resolve("meta.json"), ProblemMeta.class);
        return new ProblemContent(
                number,
                entry,
                category,
                meta,
                meta.isProject() ? NO_TESTS : read(dir.resolve("tests.json"), TestsFile.class),
                text(own(dir, language, "problem.md")),
                text(own(dir, language, "solution.md")),
                Files.exists(own(dir, language, "hints.json")) ? hints(own(dir, language, "hints.json")) : List.of(),
                text(dir.resolve(language.fileName())),
                approaches(dir, meta, language),
                dir,
                meta.isProject() ? project(language.projectRoot(dir), meta, language) : null,
                language,
                languages);
    }

    private static Path own(Path dir, Language language, String name) {
        Path own = language.projectRoot(dir).resolve(name);
        return Files.isRegularFile(own) ? own : dir.resolve(name);
    }

    private static boolean offers(Path dir, Language language, boolean project) {
        if (language == Language.JAVA) return true;
        return project ? Files.isDirectory(language.projectRoot(dir)) : Files.isRegularFile(dir.resolve(language.fileName()));
    }

    private ProjectContent project(Path root, ProblemMeta meta, Language language) {
        List<String> order = Objects.requireNonNullElse(meta.files(), List.of());
        return new ProjectContent(
                sources(root.resolve(ProjectContent.STARTER), order, language),
                sources(root.resolve(ProjectContent.TESTS), order, language),
                sources(root.resolve(ProjectContent.SOLUTION), order, language));
    }

    private List<SourceFile> sources(Path folder, List<String> order, Language language) {
        if (!Files.isDirectory(folder)) return List.of();
        Comparator<String> listedFirst = Comparator.comparingInt(name -> order.contains(name) ? order.indexOf(name) : order.size());
        try (Stream<Path> files = Files.list(folder)) {
            return files.map(f -> f.getFileName().toString())
                    .filter(language::isSourceFile)
                    .sorted(listedFirst.thenComparing(Comparator.naturalOrder()))
                    .map(name -> new SourceFile(name, text(folder.resolve(name))))
                    .toList();
        } catch (IOException e) {
            throw new ContentException("Cannot list " + folder, e);
        }
    }

    private List<ApproachContent> approaches(Path dir, ProblemMeta meta, Language language) {
        if (meta.approaches() == null) return List.of();
        return meta.approaches().stream().map(approach -> {
            if (approach.id() == null || !approach.id().matches("[a-z0-9-]+")) {
                throw new ContentException("Invalid approach id in " + dir.resolve("meta.json"), null);
            }
            Path folder = dir.resolve("approaches").resolve(approach.id());
            return new ApproachContent(approach, text(folder.resolve(language.fileName())), text(folder.resolve("explanation.md")));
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
