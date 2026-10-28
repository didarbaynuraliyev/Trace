package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

final class Jobs {
    private Jobs() {
    }

    static Map<String, Object> readSpec(Path job) throws IOException {
        return Json.parseObject(Files.readString(job.resolve("job.json")));
    }

    static void write(Path file, Object json) throws IOException {
        Files.createDirectories(file.getParent());
        Files.writeString(file, Json.write(json));
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> map(Object v) {
        if (v instanceof Map<?, ?>) return (Map<String, Object>) v;
        return Map.of();
    }

    @SuppressWarnings("unchecked")
    static List<Object> list(Object v) {
        if (v instanceof List<?>) return (List<Object>) v;
        return List.of();
    }

    static List<Map<String, Object>> maps(Object v) {
        return list(v).stream().map(Jobs::map).toList();
    }

    static List<String> strings(Object v) {
        return list(v).stream().map(String::valueOf).toList();
    }

    static long number(Object v, long fallback) {
        return v instanceof Number n ? n.longValue() : fallback;
    }

    static double decimal(Object v) {
        return v instanceof Number n ? n.doubleValue() : 0;
    }

    static String text(Object v, String fallback) {
        return v instanceof String s ? s : fallback;
    }
}
