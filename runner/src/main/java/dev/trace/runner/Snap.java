package dev.trace.runner;

import java.lang.reflect.Array;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Deque;
import java.util.HashSet;
import java.util.IdentityHashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Queue;
import java.util.Set;
import java.util.Stack;

public final class Snap {
    private static final Map<Object, Integer> IDS = new IdentityHashMap<>();
    private static final int MAX_NODES = 400;
    private static final int MAX_ITEMS = 120;
    private static final int MAX_TEXT = 400;
    private static int nextId = 1;

    private final Deque<Object> pending = new ArrayDeque<>();
    private final Set<Integer> queued = new HashSet<>();
    private final Map<String, Object> heap = new LinkedHashMap<>();

    private Snap() {
    }

    public static void init() {
        IDS.clear();
    }

    public static String snap(Object[] roots) {
        Snap s = new Snap();
        List<Object> reps = new ArrayList<>();
        for (Object root : roots) reps.add(s.rep(root));
        s.drain();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("roots", reps);
        out.put("heap", s.heap);
        return Json.write(out);
    }

    private void drain() {
        while (!pending.isEmpty() && heap.size() < MAX_NODES) {
            Object o = pending.poll();
            Map<String, Object> node = node(o);
            heap.put(String.valueOf(IDS.get(o)), node);
        }
    }

    private Object rep(Object o) {
        if (o == null || o instanceof Boolean) return o;
        if (o instanceof String s) return clip(s);
        if (o instanceof Character c) return Map.of("ch", String.valueOf(c));
        if (o instanceof Double || o instanceof Float) return decimal(((Number) o).doubleValue());
        if (o instanceof Integer || o instanceof Long || o instanceof Short || o instanceof Byte) return o;
        int id = IDS.computeIfAbsent(o, k -> nextId++);
        if (queued.add(id)) pending.add(o);
        return Map.of("r", String.valueOf(id));
    }

    private Map<String, Object> node(Object o) {
        Class<?> c = o.getClass();
        if (c.isArray()) return array(o, c);
        if (o instanceof Map<?, ?> m) return mapNode(m, c);
        if (o instanceof Collection<?> col) return collection(col, c);
        if (o instanceof CharSequence cs) return text("str", c, cs.toString());
        if (o instanceof Map.Entry<?, ?> e) return entry(e, c);
        if (c.getName().contains("$$Lambda")) return text("text", c, "λ function");
        if (isPlatform(c)) return text("text", c, String.valueOf(o));
        return object(o, c);
    }

    private Map<String, Object> array(Object o, Class<?> c) {
        int length = Array.getLength(o);
        boolean primitive = c.getComponentType().isPrimitive();
        List<Object> items = new ArrayList<>();
        for (int k = 0; k < Math.min(length, MAX_ITEMS); k++) {
            Object e = Array.get(o, k);
            items.add(primitive ? primitiveItem(e) : rep(e));
        }
        return node("array", c, length, items);
    }

    private Map<String, Object> mapNode(Map<?, ?> m, Class<?> c) {
        List<Object> items = new ArrayList<>();
        for (Map.Entry<?, ?> e : m.entrySet()) {
            if (items.size() == MAX_ITEMS) break;
            items.add(Arrays.asList(rep(e.getKey()), rep(e.getValue())));
        }
        return node("map", c, m.size(), items);
    }

    private Map<String, Object> collection(Collection<?> col, Class<?> c) {
        List<Object> items = new ArrayList<>();
        for (Object e : col) {
            if (items.size() == MAX_ITEMS) break;
            items.add(rep(e));
        }
        return node(kind(col), c, col.size(), items);
    }

    private Map<String, Object> entry(Map.Entry<?, ?> e, Class<?> c) {
        Map<String, Object> fields = new LinkedHashMap<>();
        fields.put("key", rep(e.getKey()));
        fields.put("value", rep(e.getValue()));
        return objectNode(c, fields);
    }

    private Map<String, Object> object(Object o, Class<?> c) {
        Map<String, Object> fields = new LinkedHashMap<>();
        for (Class<?> k = c; k != null && k != Object.class; k = k.getSuperclass()) {
            for (Field f : k.getDeclaredFields()) {
                if (Modifier.isStatic(f.getModifiers()) || f.isSynthetic() || !f.trySetAccessible()) continue;
                fields.put(f.getName(), read(f, o));
            }
        }
        return objectNode(c, fields);
    }

    private Object read(Field f, Object o) {
        try {
            return rep(f.get(o));
        } catch (IllegalAccessException e) {
            return "?";
        }
    }

    private static String kind(Collection<?> col) {
        if (col instanceof Set) return "set";
        if (col instanceof PriorityQueue<?>) return "pq";
        if (col instanceof Stack<?>) return "stack";
        if (col instanceof Deque<?> || col instanceof Queue<?>) return "deque";
        return "list";
    }

    private static Map<String, Object> node(String kind, Class<?> c, int length, List<Object> items) {
        Map<String, Object> n = new LinkedHashMap<>();
        n.put("k", kind);
        n.put("type", typeName(c));
        n.put("len", length);
        n.put("v", items);
        return n;
    }

    private static Map<String, Object> objectNode(Class<?> c, Map<String, Object> fields) {
        Map<String, Object> n = new LinkedHashMap<>();
        n.put("k", "obj");
        n.put("type", typeName(c));
        n.put("f", fields);
        return n;
    }

    private static Map<String, Object> text(String kind, Class<?> c, String value) {
        Map<String, Object> n = new LinkedHashMap<>();
        n.put("k", kind);
        n.put("type", typeName(c));
        n.put("v", clip(value));
        return n;
    }

    private static Object primitiveItem(Object e) {
        if (e instanceof Character c) return String.valueOf(c);
        if (e instanceof Double || e instanceof Float) return decimal(((Number) e).doubleValue());
        return e;
    }

    private static boolean isPlatform(Class<?> c) {
        String n = c.getName();
        return n.startsWith("java.") || n.startsWith("javax.") || n.startsWith("jdk.") || n.startsWith("sun.");
    }

    private static String typeName(Class<?> c) {
        if (c.getName().contains("$$Lambda")) return "lambda";
        String simple = c.getSimpleName();
        return simple.isEmpty() ? c.getName() : simple;
    }

    private static Object decimal(double d) {
        return Double.isFinite(d) ? d : String.valueOf(d);
    }

    private static String clip(String s) {
        return s.length() <= MAX_TEXT ? s : s.substring(0, MAX_TEXT) + "…";
    }
}
