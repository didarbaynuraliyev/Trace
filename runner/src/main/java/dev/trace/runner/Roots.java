package dev.trace.runner;

import com.sun.jdi.BooleanValue;
import com.sun.jdi.CharValue;
import com.sun.jdi.DoubleValue;
import com.sun.jdi.FloatValue;
import com.sun.jdi.ObjectReference;
import com.sun.jdi.PrimitiveValue;
import com.sun.jdi.StringReference;
import com.sun.jdi.Value;
import com.sun.jdi.VoidValue;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

final class Roots {
    private static final int MAX_TEXT = 400;

    record Placeholder(int index) {
    }

    private final List<ObjectReference> objects = new ArrayList<>();
    private final Map<Long, Integer> indexById = new HashMap<>();
    private List<Object> resolved = List.of();

    Object rep(Value v) {
        if (v == null || v instanceof VoidValue) return null;
        if (v instanceof StringReference s) return clip(s.value());
        if (v instanceof CharValue c) return Map.of("ch", String.valueOf(c.value()));
        if (v instanceof BooleanValue b) return b.value();
        if (v instanceof DoubleValue || v instanceof FloatValue) return decimal(((PrimitiveValue) v).doubleValue());
        if (v instanceof PrimitiveValue p) return p.longValue();
        if (v instanceof ObjectReference o) return placeholder(o);
        return String.valueOf(v);
    }

    boolean isEmpty() {
        return objects.isEmpty();
    }

    int size() {
        return objects.size();
    }

    List<ObjectReference> objects() {
        return objects;
    }

    void resolve(List<Object> reps) {
        this.resolved = reps;
    }

    Object fill(Object v) {
        if (!(v instanceof Placeholder p)) return v;
        return p.index() < resolved.size() ? resolved.get(p.index()) : "?";
    }

    void fillAll(Map<String, Object> values) {
        values.replaceAll((k, v) -> fill(v));
    }

    private Placeholder placeholder(ObjectReference o) {
        int index = indexById.computeIfAbsent(o.uniqueID(), id -> {
            objects.add(o);
            return objects.size() - 1;
        });
        return new Placeholder(index);
    }

    private static Object decimal(double d) {
        return Double.isFinite(d) ? d : String.valueOf(d);
    }

    private static String clip(String s) {
        return s.length() <= MAX_TEXT ? s : s.substring(0, MAX_TEXT) + "…";
    }
}
