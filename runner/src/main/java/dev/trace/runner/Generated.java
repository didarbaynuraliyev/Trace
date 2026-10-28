package dev.trace.runner;

import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

final class Generated {
    private static final long SEED = 42;

    private Generated() {
    }

    static List<Map<String, Object>> tests(ClassLoader loader) throws ReflectiveOperationException {
        Class<?> generator = Class.forName("Generator", true, loader);
        Method generate = generator.getDeclaredMethod("generate", Random.class);
        generate.setAccessible(true);
        List<?> inputs = (List<?>) generate.invoke(null, new Random(SEED));
        List<Map<String, Object>> tests = new ArrayList<>();
        for (Object input : inputs) tests.add(test(Jobs.map(input), tests.size() + 1));
        return tests;
    }

    private static Map<String, Object> test(Map<String, Object> input, int number) {
        Map<String, Object> json = new LinkedHashMap<>();
        input.forEach((k, v) -> json.put(k, Types.toJson(v)));
        Map<String, Object> test = new LinkedHashMap<>();
        test.put("label", "Stress test " + number);
        test.put("input", json);
        test.put("hidden", true);
        test.put("generated", true);
        return test;
    }
}
