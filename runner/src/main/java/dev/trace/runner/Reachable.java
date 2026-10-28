package dev.trace.runner;

import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.ArrayDeque;
import java.util.Collection;
import java.util.Collections;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.Set;

final class Reachable {
    private static final int LIMIT = 200_000;

    private Reachable() {
    }

    static boolean sharesNodes(Object answer, Object input) {
        Set<Object> original = collect(input);
        for (Object node : collect(answer)) {
            if (original.contains(node)) return true;
        }
        return false;
    }

    private static Set<Object> collect(Object root) {
        Set<Object> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        Deque<Object> stack = new ArrayDeque<>();
        if (isNode(root)) stack.push(root);
        while (!stack.isEmpty() && seen.size() < LIMIT) {
            Object node = stack.pop();
            if (!seen.add(node)) continue;
            for (Field f : node.getClass().getDeclaredFields()) {
                if (Modifier.isStatic(f.getModifiers()) || !f.trySetAccessible()) continue;
                push(read(f, node), stack);
            }
        }
        return seen;
    }

    private static void push(Object value, Deque<Object> stack) {
        if (value instanceof Collection<?> c) {
            for (Object item : c) if (isNode(item)) stack.push(item);
        } else if (isNode(value)) {
            stack.push(value);
        }
    }

    private static boolean isNode(Object value) {
        return value != null && !value.getClass().getName().contains(".");
    }

    private static Object read(Field f, Object node) {
        try {
            return f.get(node);
        } catch (IllegalAccessException e) {
            return null;
        }
    }
}
