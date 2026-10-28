package dev.trace.runner;

import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

final class Structures {
    private static final int MAX_NODES = 200_000;

    private Structures() {
    }

    static Object buildList(Object json, ClassLoader loader) {
        if (json == null) return null;
        Class<?> cls = Types.loadUserClass("ListNode", loader);
        Object head = null;
        Object tail = null;
        for (Object item : Types.list(json, "ListNode")) {
            Object node = newNode(cls, item);
            if (head == null) head = node;
            else set(tail, "next", node);
            tail = node;
        }
        return head;
    }

    static Object buildTree(Object json, ClassLoader loader) {
        List<?> items = json == null ? List.of() : Types.list(json, "TreeNode");
        if (items.isEmpty() || items.get(0) == null) return null;
        Class<?> cls = Types.loadUserClass("TreeNode", loader);
        Object root = newNode(cls, items.get(0));
        Deque<Object> queue = new ArrayDeque<>(List.of(root));
        int k = 1;
        while (!queue.isEmpty() && k < items.size()) {
            Object parent = queue.poll();
            k = attach(parent, "left", items, k, cls, queue);
            k = attach(parent, "right", items, k, cls, queue);
        }
        return root;
    }

    static Object toJson(Object v) {
        String name = v.getClass().getSimpleName();
        if (name.equals("ListNode")) return listToJson(v);
        if (name.equals("TreeNode")) return treeToJson(v);
        return v.toString();
    }

    private static int attach(Object parent, String side, List<?> items, int k, Class<?> cls, Deque<Object> queue) {
        if (k < items.size() && items.get(k) != null) {
            Object child = newNode(cls, items.get(k));
            set(parent, side, child);
            queue.add(child);
        }
        return k + 1;
    }

    private static List<Object> listToJson(Object head) {
        List<Object> out = new ArrayList<>();
        Set<Object> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        for (Object n = head; n != null && seen.add(n) && out.size() < MAX_NODES; n = get(n, "next")) {
            out.add(Types.toJson(get(n, "val")));
        }
        return out;
    }

    private static List<Object> treeToJson(Object root) {
        List<Object> out = new ArrayList<>();
        List<Object> nodes = new ArrayList<>();
        nodes.add(root);
        for (int k = 0; k < nodes.size() && k < MAX_NODES; k++) {
            Object n = nodes.get(k);
            out.add(n == null ? null : Types.toJson(get(n, "val")));
            if (n == null) continue;
            nodes.add(get(n, "left"));
            nodes.add(get(n, "right"));
        }
        while (!out.isEmpty() && out.get(out.size() - 1) == null) out.remove(out.size() - 1);
        return out;
    }

    private static Object newNode(Class<?> cls, Object value) {
        if (!(value instanceof Long l)) throw new InvalidInputException("Node values must be integers, got " + Json.write(value));
        try {
            Constructor<?> c = cls.getDeclaredConstructor(int.class);
            c.setAccessible(true);
            return c.newInstance((int) (long) l);
        } catch (ReflectiveOperationException e) {
            throw new SignatureException(cls.getSimpleName() + " needs a constructor taking an int");
        }
    }

    private static Object get(Object target, String field) {
        try {
            return field(target, field).get(target);
        } catch (IllegalAccessException e) {
            throw new RunnerException("Cannot read " + field, e);
        }
    }

    private static void set(Object target, String field, Object value) {
        try {
            field(target, field).set(target, value);
        } catch (IllegalAccessException e) {
            throw new RunnerException("Cannot write " + field, e);
        }
    }

    private static Field field(Object target, String name) {
        try {
            Field f = target.getClass().getDeclaredField(name);
            f.setAccessible(true);
            return f;
        } catch (NoSuchFieldException e) {
            throw new SignatureException(target.getClass().getSimpleName() + " has no field " + name);
        }
    }
}
