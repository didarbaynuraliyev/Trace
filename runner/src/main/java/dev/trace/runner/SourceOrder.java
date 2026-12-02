package dev.trace.runner;

import java.io.File;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.MethodDescriptor;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.MethodOrdererContext;

public final class SourceOrder implements MethodOrderer {
    static final String FOLDERS = "trace.project.folders";

    @Override
    public void orderMethods(MethodOrdererContext context) {
        String folders = context.getConfigurationParameter(FOLDERS).orElse("");
        Map<String, String> sources = new HashMap<>();
        context.getMethodDescriptors().sort(Comparator.comparingInt(d -> position(d, folders, sources)));
    }

    private static int position(MethodDescriptor descriptor, String folders, Map<String, String> sources) {
        String className = descriptor.getMethod().getDeclaringClass().getName();
        int nested = className.indexOf('$');
        String file = (nested < 0 ? className : className.substring(0, nested)) + ".java";
        String text = sources.computeIfAbsent(file, name -> read(folders, name));
        Matcher declaration = Pattern.compile("\\bvoid\\s+" + Pattern.quote(descriptor.getMethod().getName()) + "\\s*\\(").matcher(text);
        return declaration.find() ? declaration.start() : Integer.MAX_VALUE;
    }

    private static String read(String folders, String file) {
        for (String folder : folders.split(File.pathSeparator)) {
            Path source = Path.of(folder).resolve(file);
            if (folder.isEmpty() || !Files.isRegularFile(source)) continue;
            try {
                return Files.readString(source);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
        return "";
    }
}
