package dev.trace.runner;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class NodeStructures {
    private NodeStructures() {
    }

    static Object build(Object json, ClassLoader loader) {
        Class<?> cls = Types.loadUserClass("Node", loader);
        if (Reflect.hasField(cls, "random")) return buildRandomList(json, cls);
        if (Reflect.hasField(cls, "neighbors")) return buildGraph(json, cls);
        throw new SignatureException("Unsupported Node class");
    }

    static Object toJson(Object node) {
        if (Reflect.hasField(node.getClass(), "random")) return randomListToJson(node);
        if (Reflect.hasField(node.getClass(), "neighbors")) return graphToJson(node);
        return node.toString();
    }

    private static Object buildRandomList(Object json, Class<?> cls) {
        if (json == null) return null;
        List<?> items = Types.list(json, "Node");
        List<Object> nodes = new ArrayList<>();
        for (Object item : items) nodes.add(Reflect.newNode(cls, Types.list(item, "[val, randomIndex]").get(0)));
        for (int i = 0; i < nodes.size(); i++) {
            if (i + 1 < nodes.size()) Reflect.set(nodes.get(i), "next", nodes.get(i + 1));
            Object random = Types.list(items.get(i), "[val, randomIndex]").get(1);
            if (random instanceof Long r) Reflect.set(nodes.get(i), "random", nodes.get((int) (long) r));
        }
        return nodes.isEmpty() ? null : nodes.get(0);
    }

    private static List<Object> randomListToJson(Object head) {
        Map<Object, Integer> index = new IdentityHashMap<>();
        List<Object> nodes = new ArrayList<>();
        for (Object n = head; n != null && !index.containsKey(n) && nodes.size() < Structures.MAX_NODES; n = Reflect.get(n, "next")) {
            index.put(n, nodes.size());
            nodes.add(n);
        }
        List<Object> out = new ArrayList<>();
        for (Object n : nodes) {
            Object random = Reflect.get(n, "random");
            out.add(Arrays.asList((long) Reflect.intValue(n), random == null ? null : (long) index.getOrDefault(random, -1)));
        }
        return out;
    }

    private static Object buildGraph(Object json, Class<?> cls) {
        List<?> adjacency = json == null ? List.of() : Types.list(json, "adjacency list");
        if (adjacency.isEmpty()) return null;
        List<Object> nodes = new ArrayList<>();
        for (int i = 0; i < adjacency.size(); i++) nodes.add(Reflect.newNode(cls, (long) (i + 1)));
        for (int i = 0; i < adjacency.size(); i++) {
            List<Object> neighbors = new ArrayList<>();
            for (Object v : Types.list(adjacency.get(i), "neighbors")) neighbors.add(nodes.get((int) (long) (Long) v - 1));
            Reflect.set(nodes.get(i), "neighbors", neighbors);
        }
        return nodes.get(0);
    }

    private static List<Object> graphToJson(Object start) {
        Map<Integer, Object> byValue = new LinkedHashMap<>();
        Deque<Object> queue = new ArrayDeque<>(List.of(start));
        Map<Object, Boolean> seen = new IdentityHashMap<>();
        seen.put(start, true);
        while (!queue.isEmpty() && byValue.size() < 10_000) {
            Object node = queue.poll();
            byValue.put(Reflect.intValue(node), node);
            for (Object next : neighbors(node)) {
                if (seen.put(next, true) == null) queue.add(next);
            }
        }
        List<Object> out = new ArrayList<>();
        byValue.keySet().stream().sorted().forEach(v -> out.add(neighbors(byValue.get(v)).stream()
                .map(n -> (Object) (long) Reflect.intValue(n)).toList()));
        return out;
    }

    private static List<Object> neighbors(Object node) {
        Object value = Reflect.get(node, "neighbors");
        return value instanceof Collection<?> c ? new ArrayList<>(c) : List.of();
    }
}
