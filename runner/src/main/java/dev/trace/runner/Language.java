package dev.trace.runner;

import java.nio.file.Path;
import java.util.Arrays;

enum Language {
    JAVA("java", "Java", "Solution.java", ".java", "", 1.0, "OutOfMemoryError"),
    CSHARP("csharp", "C#", "Solution.cs", ".cs", "csharp", 1.5, "OutOfMemoryException"),
    PYTHON("python", "Python", "solution.py", ".py", "python", 3.0, "MemoryError"),
    TYPESCRIPT("typescript", "TypeScript", "solution.ts", ".ts", "typescript", 1.5, "JavaScript heap out of memory");

    private final String id;
    private final String title;
    private final String userFile;
    private final String extension;
    private final String projectFolder;
    private final double timeFactor;
    private final String memoryError;

    Language(String id, String title, String userFile, String extension, String projectFolder, double timeFactor,
             String memoryError) {
        this.id = id;
        this.title = title;
        this.userFile = userFile;
        this.extension = extension;
        this.projectFolder = projectFolder;
        this.timeFactor = timeFactor;
        this.memoryError = memoryError;
    }

    static Language of(Object id) {
        if (id == null) return JAVA;
        return Arrays.stream(values()).filter(l -> l.id.equals(id)).findFirst()
                .orElseThrow(() -> new UnsupportedLanguageException("This runner cannot judge " + id + " yet"));
    }

    static Language ofFile(Path file) {
        String name = file.getFileName().toString();
        return Arrays.stream(values()).filter(l -> name.endsWith(l.extension)).findFirst()
                .orElseThrow(() -> new UnsupportedLanguageException("No language uses files like " + name));
    }

    String id() {
        return id;
    }

    String title() {
        return title;
    }

    String userFile() {
        return userFile;
    }

    String extension() {
        return extension;
    }

    String memoryError() {
        return memoryError;
    }

    long scale(long limitMs) {
        return Math.round(limitMs * timeFactor);
    }

    Path projectRoot(Path problem) {
        return projectFolder.isEmpty() ? problem : problem.resolve(projectFolder);
    }

    Path reference(Path problem) {
        return problem.resolve(userFile);
    }

    Toolchain toolchain() {
        if (this == PYTHON) return PythonToolchain.INSTANCE;
        if (this == CSHARP) return CSharpToolchain.INSTANCE;
        if (this == TYPESCRIPT) return TypeScriptToolchain.INSTANCE;
        throw new UnsupportedLanguageException(title + " code runs inside the runner itself");
    }
}
