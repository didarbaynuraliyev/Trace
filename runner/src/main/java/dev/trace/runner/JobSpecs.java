package dev.trace.runner;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class JobSpecs {
    private static final List<String> COPIED = List.of("signature", "kind", "roundtrip", "compare", "supportClasses",
            "timeLimitMs", "className", "design", "inPlace", "cycle", "nodeRefs", "output", "distinctFrom");

    private JobSpecs() {
    }

    static Map<String, Object> of(Map<String, Object> meta, List<Map<String, Object>> tests, String mode, boolean full) {
        Map<String, Object> spec = new LinkedHashMap<>();
        for (String key : COPIED) {
            if (meta.containsKey(key)) spec.put(key, meta.get(key));
        }
        spec.put("mode", mode);
        spec.put("tests", tests);
        spec.put("fullValues", full);
        return spec;
    }

    static List<Map<String, Object>> labelled(Map<String, Object> testsJson) {
        List<Map<String, Object>> out = new ArrayList<>();
        add(out, testsJson.get("examples"), "Example", false);
        add(out, testsJson.get("hidden"), "Hidden test", true);
        return out;
    }

    private static void add(List<Map<String, Object>> out, Object tests, String label, boolean hidden) {
        List<Map<String, Object>> list = Jobs.maps(tests);
        for (int k = 0; k < list.size(); k++) {
            Map<String, Object> test = new LinkedHashMap<>();
            test.put("label", label + " " + (k + 1));
            test.put("hidden", hidden);
            test.put("input", list.get(k).get("input"));
            if (list.get(k).containsKey("expected")) test.put("expected", list.get(k).get("expected"));
            out.add(test);
        }
    }
}
