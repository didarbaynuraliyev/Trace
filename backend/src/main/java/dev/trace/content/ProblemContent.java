package dev.trace.content;

import java.nio.file.Path;
import java.util.List;

public record ProblemContent(
        int number,
        RoadmapFile.Entry entry,
        RoadmapFile.Category category,
        ProblemMeta meta,
        TestsFile tests,
        String statement,
        String solution,
        List<Hint> hints,
        String referenceCode,
        List<ApproachContent> approaches,
        Path directory,
        ProjectContent project) {

    public Path referenceFile() {
        return directory.resolve("Solution.java");
    }

    public boolean isProject() {
        return project != null;
    }
}
