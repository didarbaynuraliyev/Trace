package dev.trace.runner;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

final class Structures {
    static final int MAX_NODES = 1_000_000;

    private Structures() {
    }

    static Object buildList(Object json, ClassLoader loader) {
        if (json == null) return null;
        Class<?> cls = Types.loadUserClass("ListNode", loader);
        Object head = null;
        Object tail = null;
        for (Object item : Types.list(json, "ListNode")) {
            Object node = Reflect.newNode(cls, item);
            if (head == null) head = node;
            else Reflect.set(tail, "next", node);
            tail = node;
        }
        return head;
    }

    static Object buildTree(Object json, ClassLoader loader) {
        List<?> items = json == null ? List.of() : Types.list(json, "TreeNode");
        if (items.isEmpty() || items.get(0) == null) return null;
        Class<?> cls = Types.loadUserClass("TreeNode", loader);
        Object root = Reflect.newNode(cls, items.get(0));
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
        if (name.equals("Node")) return NodeStructures.toJson(v);
        return v.toString();
    }

    static void linkCycle(Object head, int pos) {
        if (head == null || pos < 0) return;
        List<Object> nodes = new ArrayList<>();
        for (Object n = head; n != null; n = Reflect.get(n, "next")) nodes.add(n);
        if (pos >= nodes.size()) throw new InvalidInputException("pos " + pos + " is outside the list");
        Reflect.set(nodes.get(nodes.size() - 1), "next", nodes.get(pos));
    }

    static Object findInTree(Object root, long value) {
        Deque<Object> stack = new ArrayDeque<>();
        if (root != null) stack.push(root);
        while (!stack.isEmpty()) {
            Object node = stack.pop();
            if (Reflect.intValue(node) == value) return node;
            for (String side : List.of("left", "right")) {
                Object child = Reflect.get(node, side);
                if (child != null) stack.push(child);
            }
        }
        throw new InvalidInputException("No node with value " + value + " in the tree");
    }

    private static int attach(Object parent, String side, List<?> items, int k, Class<?> cls, Deque<Object> queue) {
        if (k < items.size() && items.get(k) != null) {
            Object child = Reflect.newNode(cls, items.get(k));
            Reflect.set(parent, side, child);
            queue.add(child);
        }
        return k + 1;
    }

    private static List<Object> listToJson(Object head) {
        List<Object> out = new ArrayList<>();
        Set<Object> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        for (Object n = head; n != null && seen.add(n) && out.size() < MAX_NODES; n = Reflect.get(n, "next")) {
            out.add(Types.toJson(Reflect.get(n, "val")));
        }
        return out;
    }

    private static List<Object> treeToJson(Object root) {
        List<Object> out = new ArrayList<>();
        List<Object> nodes = new ArrayList<>();
        nodes.add(root);
        for (int k = 0; k < nodes.size() && k < MAX_NODES; k++) {
            Object n = nodes.get(k);
            out.add(n == null ? null : Types.toJson(Reflect.get(n, "val")));
            if (n == null) continue;
            nodes.add(Reflect.get(n, "left"));
            nodes.add(Reflect.get(n, "right"));
        }
        while (!out.isEmpty() && out.get(out.size() - 1) == null) out.remove(out.size() - 1);
        return out;
    }
}
