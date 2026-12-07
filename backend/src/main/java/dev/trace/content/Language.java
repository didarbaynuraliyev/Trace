package dev.trace.content;

import dev.trace.common.BadRequestException;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;

public enum Language {
    JAVA("java", "Java", "Solution.java", "java"),
    PYTHON("python", "Python", "solution.py", "py"),
    CSHARP("csharp", "C#", "Solution.cs", "cs"),
    TYPESCRIPT("typescript", "TypeScript", "solution.ts", "ts");

    private static final String UNKNOWN = "Unknown language. Choose java, python, csharp or typescript.";

    private final String id;
    private final String label;
    private final String fileName;
    private final String sourceName;

    Language(String id, String label, String fileName, String extension) {
        this.id = id;
        this.label = label;
        this.fileName = fileName;
        this.sourceName = "[A-Za-z_][A-Za-z0-9_.-]*\\." + extension;
    }

    public static Language of(String id) {
        if (id == null || id.isBlank()) return JAVA;
        return Arrays.stream(values()).filter(language -> language.id.equals(id)).findFirst()
                .orElseThrow(() -> new BadRequestException(UNKNOWN));
    }

    public static List<String> ids(List<Language> languages) {
        return languages.stream().map(Language::id).toList();
    }

    public String id() {
        return id;
    }

    public String label() {
        return label;
    }

    public String fileName() {
        return fileName;
    }

    public Path projectRoot(Path problemDir) {
        return this == JAVA ? problemDir : problemDir.resolve(id);
    }

    public boolean isSourceFile(String name) {
        return name.matches(sourceName);
    }
}
