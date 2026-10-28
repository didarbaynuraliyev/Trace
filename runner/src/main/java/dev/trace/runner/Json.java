package dev.trace.runner;

import java.lang.reflect.Array;
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class Json {
    private final String s;
    private int i;

    private Json(String s) {
        this.s = s;
    }

    public static Object parse(String text) {
        Json p = new Json(text);
        p.ws();
        Object v = p.value();
        p.ws();
        if (p.i != p.s.length()) throw p.error("Unexpected trailing characters");
        return v;
    }

    @SuppressWarnings("unchecked")
    public static Map<String, Object> parseObject(String text) {
        Object v = parse(text);
        if (!(v instanceof Map)) throw new JsonException("Expected a JSON object");
        return (Map<String, Object>) v;
    }

    private Object value() {
        if (i >= s.length()) throw error("Unexpected end of input");
        return switch (s.charAt(i)) {
            case '{' -> object();
            case '[' -> array();
            case '"' -> string();
            case 't' -> literal("true", Boolean.TRUE);
            case 'f' -> literal("false", Boolean.FALSE);
            case 'n' -> literal("null", null);
            default -> number();
        };
    }

    private Map<String, Object> object() {
        Map<String, Object> m = new LinkedHashMap<>();
        i++;
        ws();
        if (peek() == '}') {
            i++;
            return m;
        }
        while (true) {
            ws();
            if (peek() != '"') throw error("Expected a string key");
            String k = string();
            ws();
            if (next() != ':') throw error("Expected ':'");
            ws();
            m.put(k, value());
            ws();
            char c = next();
            if (c == '}') return m;
            if (c != ',') throw error("Expected ',' or '}'");
        }
    }

    private List<Object> array() {
        List<Object> a = new ArrayList<>();
        i++;
        ws();
        if (peek() == ']') {
            i++;
            return a;
        }
        while (true) {
            ws();
            a.add(value());
            ws();
            char c = next();
            if (c == ']') return a;
            if (c != ',') throw error("Expected ',' or ']'");
        }
    }

    private String string() {
        i++;
        StringBuilder sb = new StringBuilder();
        while (true) {
            if (i >= s.length()) throw error("Unterminated string");
            char c = s.charAt(i++);
            if (c == '"') return sb.toString();
            if (c == '\\') escape(sb);
            else sb.append(c);
        }
    }

    private void escape(StringBuilder sb) {
        char e = s.charAt(i++);
        switch (e) {
            case '"', '\\', '/' -> sb.append(e);
            case 'b' -> sb.append('\b');
            case 'f' -> sb.append('\f');
            case 'n' -> sb.append('\n');
            case 'r' -> sb.append('\r');
            case 't' -> sb.append('\t');
            case 'u' -> {
                sb.append((char) Integer.parseInt(s.substring(i, i + 4), 16));
                i += 4;
            }
            default -> throw error("Bad escape \\" + e);
        }
    }

    private Object number() {
        int start = i;
        while (i < s.length() && "0123456789+-.eE".indexOf(s.charAt(i)) >= 0) i++;
        String t = s.substring(start, i);
        if (t.isEmpty() || t.equals("-")) throw error("Unexpected character '" + peek() + "'");
        try {
            boolean integral = t.indexOf('.') < 0 && t.indexOf('e') < 0 && t.indexOf('E') < 0;
            return integral ? integer(t) : Double.parseDouble(t);
        } catch (NumberFormatException ex) {
            throw error("Bad number '" + t + "'");
        }
    }

    private static Object integer(String t) {
        try {
            return Long.parseLong(t);
        } catch (NumberFormatException tooBig) {
            return new BigInteger(t).doubleValue();
        }
    }

    private Object literal(String word, Object v) {
        if (!s.startsWith(word, i)) throw error("Unexpected token");
        i += word.length();
        return v;
    }

    private void ws() {
        while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++;
    }

    private char peek() {
        return i < s.length() ? s.charAt(i) : '\0';
    }

    private char next() {
        if (i >= s.length()) throw error("Unexpected end of input");
        return s.charAt(i++);
    }

    private JsonException error(String msg) {
        return new JsonException(msg + " at position " + i);
    }

    public static String write(Object v) {
        StringBuilder sb = new StringBuilder();
        write(v, sb, -1, 0);
        return sb.toString();
    }

    public static String writePretty(Object v) {
        StringBuilder sb = new StringBuilder();
        write(v, sb, 2, 0);
        return sb.append('\n').toString();
    }

    private static void write(Object v, StringBuilder sb, int indent, int depth) {
        if (v == null) sb.append("null");
        else if (v instanceof String str) quote(str, sb);
        else if (v instanceof Character ch) quote(String.valueOf(ch), sb);
        else if (v instanceof Double || v instanceof Float) writeDecimal(((Number) v).doubleValue(), sb);
        else if (v instanceof Number || v instanceof Boolean) sb.append(v);
        else if (v instanceof Map<?, ?> m) writeMap(m, sb, indent, depth);
        else if (v instanceof Collection<?> c) writeList(new ArrayList<>(c), sb, indent, depth);
        else if (v.getClass().isArray()) writeList(arrayItems(v), sb, indent, depth);
        else quote(v.toString(), sb);
    }

    private static void writeDecimal(double d, StringBuilder sb) {
        if (Double.isNaN(d) || Double.isInfinite(d)) quote(Double.toString(d), sb);
        else sb.append(d);
    }

    private static List<Object> arrayItems(Object array) {
        List<Object> items = new ArrayList<>();
        for (int k = 0; k < Array.getLength(array); k++) items.add(Array.get(array, k));
        return items;
    }

    private static void writeMap(Map<?, ?> m, StringBuilder sb, int indent, int depth) {
        boolean flat = indent < 0 || m.values().stream().allMatch(Json::isFlat);
        sb.append('{');
        int k = 0;
        for (Map.Entry<?, ?> e : m.entrySet()) {
            if (k++ > 0) sb.append(flat && indent >= 0 ? ", " : ",");
            if (!flat) newline(sb, indent, depth + 1);
            quote(String.valueOf(e.getKey()), sb);
            sb.append(indent >= 0 ? ": " : ":");
            write(e.getValue(), sb, indent, depth + 1);
        }
        if (!flat && k > 0) newline(sb, indent, depth);
        sb.append('}');
    }

    private static void writeList(List<Object> items, StringBuilder sb, int indent, int depth) {
        boolean flat = indent < 0 || items.stream().allMatch(Json::isScalar)
                || items.stream().allMatch(Json::isFlat) && write(items).length() <= 120;
        sb.append('[');
        for (int k = 0; k < items.size(); k++) {
            if (k > 0) sb.append(flat && indent >= 0 ? ", " : ",");
            if (!flat) newline(sb, indent, depth + 1);
            write(items.get(k), sb, indent, depth + 1);
        }
        if (!flat && !items.isEmpty()) newline(sb, indent, depth);
        sb.append(']');
    }

    private static boolean isScalar(Object o) {
        return !(o instanceof Map) && !(o instanceof Collection) && (o == null || !o.getClass().isArray());
    }

    private static boolean isFlat(Object o) {
        return isScalar(o) || o instanceof Collection<?> c && c.size() <= 40 && c.stream().allMatch(Json::isScalar);
    }

    private static void newline(StringBuilder sb, int indent, int depth) {
        sb.append('\n').append(" ".repeat(indent * depth));
    }

    private static void quote(String str, StringBuilder sb) {
        sb.append('"');
        for (int k = 0; k < str.length(); k++) {
            char c = str.charAt(k);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> sb.append(c < 0x20 ? String.format("\\u%04x", (int) c) : String.valueOf(c));
            }
        }
        sb.append('"');
    }
}
