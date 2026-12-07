package dev.trace.runner;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.JavaCompiler;
import javax.tools.JavaFileObject;
import javax.tools.StandardJavaFileManager;
import javax.tools.ToolProvider;

final class Workspace {
    static final String IMPORTS = "import java.util.*; import java.util.function.*; import java.util.stream.*; ";

    record Compiled(Path out, List<Map<String, Object>> errors, Set<String> classNames) {
        boolean ok() {
            return errors.isEmpty();
        }
    }

    private Workspace() {
    }

    static Compiled compile(Path sources, Path work, List<String> support) throws IOException {
        Path src = Files.createDirectories(work.resolve("src"));
        Path out = Files.createDirectories(work.resolve("out"));
        List<Path> files = copySources(sources, src, support);
        List<Map<String, Object>> errors = javac(files, out, out.toString(), IMPORTS.length());
        return new Compiled(out, errors, errors.isEmpty() ? classNames(out) : Set.of());
    }

    static Compiled compileProject(List<Path> folders, Path work) throws IOException {
        Path out = Files.createDirectories(work.resolve("out"));
        List<Path> files = new ArrayList<>();
        for (Path folder : folders) files.addAll(javaFiles(folder));
        String classpath = out + File.pathSeparator + System.getProperty("java.class.path");
        List<Map<String, Object>> errors = javac(files, out, classpath, 0);
        return new Compiled(out, errors, errors.isEmpty() ? classNames(out) : Set.of());
    }

    static List<Path> javaFiles(Path folder) throws IOException {
        return files(folder, ".java");
    }

    static List<Path> files(Path folder, String extension) throws IOException {
        if (!Files.isDirectory(folder)) return List.of();
        try (Stream<Path> listing = Files.list(folder)) {
            return listing.filter(f -> f.toString().endsWith(extension)).sorted().toList();
        }
    }

    private static List<Path> copySources(Path sources, Path src, List<String> support) throws IOException {
        List<Path> files = new ArrayList<>();
        try (Stream<Path> listing = Files.list(sources)) {
            for (Path p : listing.filter(f -> f.toString().endsWith(".java")).toList()) {
                Path target = src.resolve(p.getFileName().toString());
                Files.writeString(target, IMPORTS + Files.readString(p));
                files.add(target);
            }
        }
        for (String name : support) files.add(writeSupport(src, name));
        return files;
    }

    private static Path writeSupport(Path src, String name) throws IOException {
        try (InputStream in = Workspace.class.getResourceAsStream("/support/" + name + ".java")) {
            if (in == null) throw new SignatureException("Unknown support class " + name);
            Path target = src.resolve(name + ".java");
            Files.writeString(target, IMPORTS + new String(in.readAllBytes(), StandardCharsets.UTF_8));
            return target;
        }
    }

    private static List<Map<String, Object>> javac(List<Path> files, Path out, String classpath, int shift)
            throws IOException {
        JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
        DiagnosticCollector<JavaFileObject> diagnostics = new DiagnosticCollector<>();
        try (StandardJavaFileManager fm = compiler.getStandardFileManager(diagnostics, Locale.ENGLISH, StandardCharsets.UTF_8)) {
            List<String> options = List.of("-g", "-d", out.toString(), "--release", "21", "-proc:none",
                    "-nowarn", "-encoding", "UTF-8", "-cp", classpath);
            compiler.getTask(null, fm, diagnostics, options, null, fm.getJavaFileObjectsFromPaths(files)).call();
        }
        return diagnostics.getDiagnostics().stream()
                .filter(d -> d.getKind() == Diagnostic.Kind.ERROR)
                .map(d -> describe(d, shift))
                .toList();
    }

    private static Map<String, Object> describe(Diagnostic<? extends JavaFileObject> d, int shift) {
        long line = d.getLineNumber();
        long column = d.getColumnNumber();
        if (line == 1) column = Math.max(1, column - shift);
        Map<String, Object> e = new LinkedHashMap<>();
        e.put("file", d.getSource() == null ? null : Path.of(d.getSource().toUri()).getFileName().toString());
        e.put("line", line);
        e.put("column", column);
        e.put("message", d.getMessage(Locale.ENGLISH));
        return e;
    }

    private static Set<String> classNames(Path out) throws IOException {
        try (Stream<Path> listing = Files.list(out)) {
            return listing.map(p -> p.getFileName().toString())
                    .filter(n -> n.endsWith(".class"))
                    .map(n -> n.substring(0, n.length() - ".class".length()))
                    .collect(Collectors.toSet());
        }
    }
}
