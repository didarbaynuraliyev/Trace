package dev.trace.runner;

import java.lang.reflect.Array;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class Types {
    private static final int TEXT_PREVIEW = 400;

    private Types() {
    }

    public static Object fromJson(Object json, String type, ClassLoader loader) {
        String t = type.trim();
        if (t.endsWith("[]")) return toArray(json, t.substring(0, t.length() - 2), loader);
        if (t.startsWith("List<")) return toList(json, genericArgument(t), loader);
        if (t.equals("ListNode")) return Structures.buildList(json, loader);
        if (t.equals("TreeNode")) return Structures.buildTree(json, loader);
        if (t.equals("Node")) return NodeStructures.build(json, loader);
        return scalar(json, t);
    }

    public static Object toJson(Object v) {
        if (v == null || v instanceof Boolean || v instanceof String) return v;
        if (v instanceof Double || v instanceof Float) return ((Number) v).doubleValue();
        if (v instanceof Number n) return n.longValue();
        if (v instanceof Character c) return String.valueOf(c);
        if (v.getClass().isArray()) return arrayToJson(v);
        if (v instanceof Collection<?> c) return c.stream().map(Types::toJson).toList();
        if (v instanceof Map<?, ?> m) return mapToJson(m);
        return Structures.toJson(v);
    }

    public static Object preview(Object json, int maxItems) {
        if (json instanceof String s && s.length() > TEXT_PREVIEW) {
            return s.substring(0, TEXT_PREVIEW) + "… (" + (s.length() - TEXT_PREVIEW) + " more chars)";
        }
        if (json instanceof List<?> l) return previewList(l, maxItems);
        if (json instanceof Map<?, ?> m) {
            Map<String, Object> out = new LinkedHashMap<>();
            m.forEach((k, v) -> out.put(String.valueOf(k), preview(v, maxItems)));
            return out;
        }
        return json;
    }

    static Class<?> classFor(String type, ClassLoader loader) {
        String t = type.trim();
        if (t.endsWith("[]")) return classFor(t.substring(0, t.length() - 2), loader).arrayType();
        if (t.startsWith("List<")) return List.class;
        return switch (t) {
            case "int" -> int.class;
            case "long" -> long.class;
            case "double" -> double.class;
            case "boolean" -> boolean.class;
            case "char" -> char.class;
            case "Integer" -> Integer.class;
            case "Long" -> Long.class;
            case "Double" -> Double.class;
            case "Boolean" -> Boolean.class;
            case "Character" -> Character.class;
            case "String" -> String.class;
            default -> loadUserClass(t, loader);
        };
    }

    static Class<?> loadUserClass(String name, ClassLoader loader) {
        try {
            return Class.forName(name, true, loader);
        } catch (ClassNotFoundException e) {
            throw new SignatureException("Class " + name + " is not available");
        }
    }

    static List<?> list(Object json, String type) {
        if (json instanceof List<?> l) return l;
        throw new InvalidInputException("Expected a JSON array for " + type + " but got " + Json.write(json));
    }

    private static Object toArray(Object json, String component, ClassLoader loader) {
        if (json == null) return null;
        List<?> items = list(json, component + "[]");
        Object array = Array.newInstance(classFor(component, loader), items.size());
        for (int k = 0; k < items.size(); k++) Array.set(array, k, fromJson(items.get(k), component, loader));
        return array;
    }

    private static List<Object> toList(Object json, String element, ClassLoader loader) {
        if (json == null) return null;
        List<Object> out = new ArrayList<>();
        for (Object item : list(json, "List<" + element + ">")) out.add(fromJson(item, element, loader));
        return out;
    }

    private static String genericArgument(String type) {
        return type.substring(type.indexOf('<') + 1, type.lastIndexOf('>'));
    }

    private static Object scalar(Object json, String type) {
        if (json == null && Character.isUpperCase(type.charAt(0))) return null;
        return switch (type) {
            case "int", "Integer" -> intValue(json, type);
            case "long", "Long" -> number(json, type).longValue();
            case "double", "Double" -> number(json, type).doubleValue();
            case "boolean", "Boolean" -> bool(json, type);
            case "char", "Character" -> character(json, type);
            case "String" -> text(json, type);
            default -> throw new SignatureException("Unsupported type: " + type);
        };
    }

    private static int intValue(Object json, String type) {
        Number n = number(json, type);
        if (!(n instanceof Long l) || l < Integer.MIN_VALUE || l > Integer.MAX_VALUE) {
            throw new InvalidInputException("Expected a 32-bit integer but got " + Json.write(json));
        }
        return (int) (long) l;
    }

    private static Number number(Object json, String type) {
        if (json instanceof Number n) return n;
        throw new InvalidInputException("Expected a number for " + type + " but got " + Json.write(json));
    }

    private static boolean bool(Object json, String type) {
        if (json instanceof Boolean b) return b;
        throw new InvalidInputException("Expected true/false for " + type + " but got " + Json.write(json));
    }

    private static char character(Object json, String type) {
        if (json instanceof String s && s.length() == 1) return s.charAt(0);
        throw new InvalidInputException("Expected a one-character string for " + type + " but got " + Json.write(json));
    }

    private static String text(Object json, String type) {
        if (json instanceof String s) return s;
        throw new InvalidInputException("Expected a string for " + type + " but got " + Json.write(json));
    }

    private static List<Object> arrayToJson(Object array) {
        int n = Array.getLength(array);
        List<Object> out = new ArrayList<>(n);
        for (int k = 0; k < n; k++) out.add(toJson(Array.get(array, k)));
        return out;
    }

    private static Map<String, Object> mapToJson(Map<?, ?> m) {
        Map<String, Object> out = new LinkedHashMap<>();
        m.forEach((k, v) -> out.put(String.valueOf(k), toJson(v)));
        return out;
    }

    private static List<Object> previewList(List<?> l, int maxItems) {
        List<Object> out = new ArrayList<>();
        int inner = Math.max(8, maxItems / 4);
        for (int k = 0; k < Math.min(l.size(), maxItems); k++) out.add(preview(l.get(k), inner));
        if (l.size() > maxItems) out.add("… " + (l.size() - maxItems) + " more");
        return out;
    }
}
