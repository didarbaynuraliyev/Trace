package dev.trace.content;

import java.util.List;

public record ProjectContent(List<SourceFile> starter, List<SourceFile> tests, List<SourceFile> solution) {
    public static final String STARTER = "starter";
    public static final String TESTS = "tests";
    public static final String HIDDEN = "hidden";
    public static final String SOLUTION = "solution";

    public List<String> starterNames() {
        return starter.stream().map(SourceFile::name).toList();
    }
}
