package dev.trace.runner;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

public final class Compare {
    private static final double EPSILON = 1e-5;

    private Compare() {
    }

    public static boolean matches(Object expected, Object actual, String mode) {
        return deepEquals(normalize(expected, mode), normalize(actual, mode));
    }

    static Object normalize(Object v, String mode) {
        if (mode == null) return v;
        return switch (mode) {
            case "unordered" -> v instanceof List<?> l ? sorted(new ArrayList<>(l)) : v;
            case "unordered-deep" -> deepSorted(v);
            default -> v;
        };
    }

    static boolean deepEquals(Object a, Object b) {
        if (a == null || b == null) return a == b;
        if (a instanceof Number x && b instanceof Number y) return numbersEqual(x, y);
        if (a instanceof List<?> x && b instanceof List<?> y) return listsEqual(x, y);
        if (a instanceof Map<?, ?> x && b instanceof Map<?, ?> y) return mapsEqual(x, y);
        return a.equals(b);
    }

    private static Object deepSorted(Object v) {
        if (!(v instanceof List<?> l)) return v;
        List<Object> out = new ArrayList<>();
        for (Object e : l) out.add(deepSorted(e));
        return sorted(out);
    }

    private static List<Object> sorted(List<Object> l) {
        l.sort(Comparator.comparing(Json::write));
        return l;
    }

    private static boolean numbersEqual(Number x, Number y) {
        if (x instanceof Long && y instanceof Long) return x.equals(y);
        double p = x.doubleValue();
        double q = y.doubleValue();
        return Math.abs(p - q) <= EPSILON * Math.max(1, Math.abs(p));
    }

    private static boolean listsEqual(List<?> x, List<?> y) {
        if (x.size() != y.size()) return false;
        for (int k = 0; k < x.size(); k++) {
            if (!deepEquals(x.get(k), y.get(k))) return false;
        }
        return true;
    }

    private static boolean mapsEqual(Map<?, ?> x, Map<?, ?> y) {
        if (!x.keySet().equals(y.keySet())) return false;
        for (Object k : x.keySet()) {
            if (!deepEquals(x.get(k), y.get(k))) return false;
        }
        return true;
    }
}
