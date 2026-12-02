package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

record ProjectFiles(Set<String> user, Set<String> tests, Set<String> hidden) {
    static final String USER = "user";
    static final String TESTS = "tests";
    static final String HIDDEN = "hidden";
    private static final String TEST_SUFFIX = "Test.java";

    static ProjectFiles of(Path job) throws IOException {
        return new ProjectFiles(names(job.resolve(USER)), names(job.resolve(TESTS)), names(job.resolve(HIDDEN)));
    }

    List<Path> folders(Path job) {
        return Stream.of(USER, TESTS, HIDDEN).map(job::resolve).toList();
    }

    List<String> testClasses() {
        return Stream.concat(tests.stream(), hidden.stream())
                .filter(name -> name.endsWith(TEST_SUFFIX))
                .map(name -> name.substring(0, name.length() - ".java".length()))
                .sorted()
                .toList();
    }

    boolean hiddenClass(String className) {
        int nested = className.indexOf('$');
        String outer = nested < 0 ? className : className.substring(0, nested);
        return hidden.contains(outer + ".java");
    }

    boolean editable(String file) {
        return user.contains(file);
    }

    boolean visibleTest(String file) {
        return tests.contains(file);
    }

    private static Set<String> names(Path folder) throws IOException {
        return Workspace.javaFiles(folder).stream().map(p -> p.getFileName().toString()).collect(Collectors.toSet());
    }
}
