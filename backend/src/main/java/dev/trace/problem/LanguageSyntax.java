package dev.trace.problem;

import dev.trace.common.ContentException;
import dev.trace.content.Language;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class LanguageSyntax {
    private static final String LIST = "List<";
    private static final String ARRAY = "[]";
    private static final Set<String> NODES = Set.of("ListNode", "TreeNode", "Node");
    private static final Map<String, String> PYTHON_TYPES = Map.ofEntries(
            Map.entry("int", "int"), Map.entry("Integer", "int"), Map.entry("long", "int"), Map.entry("Long", "int"),
            Map.entry("double", "float"), Map.entry("Double", "float"), Map.entry("boolean", "bool"), Map.entry("Boolean", "bool"),
            Map.entry("char", "str"), Map.entry("Character", "str"), Map.entry("String", "str"), Map.entry("void", "None"),
            Map.entry("Object", "object"));
    private static final Map<String, String> CSHARP_TYPES = Map.ofEntries(
            Map.entry("int", "int"), Map.entry("Integer", "int"), Map.entry("long", "long"), Map.entry("Long", "long"),
            Map.entry("double", "double"), Map.entry("Double", "double"), Map.entry("boolean", "bool"), Map.entry("Boolean", "bool"),
            Map.entry("char", "char"), Map.entry("Character", "char"), Map.entry("String", "string"), Map.entry("void", "void"),
            Map.entry("Object", "object"));
    private static final Map<String, String> TYPESCRIPT_TYPES = Map.ofEntries(
            Map.entry("int", "number"), Map.entry("Integer", "number"), Map.entry("long", "number"), Map.entry("Long", "number"),
            Map.entry("double", "number"), Map.entry("Double", "number"), Map.entry("boolean", "boolean"), Map.entry("Boolean", "boolean"),
            Map.entry("char", "string"), Map.entry("Character", "string"), Map.entry("String", "string"), Map.entry("void", "void"),
            Map.entry("Object", "unknown"));
    private static final Set<String> PYTHON_RESERVED = Set.of("False", "None", "True", "and", "as", "assert", "async", "await",
            "break", "class", "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if",
            "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "self", "try", "while", "with", "yield");
    private static final Set<String> CSHARP_RESERVED = Set.of("as", "base", "checked", "decimal", "delegate", "event", "explicit",
            "extern", "fixed", "foreach", "implicit", "in", "internal", "is", "lock", "namespace", "object", "operator", "out",
            "override", "params", "readonly", "ref", "sbyte", "sealed", "sizeof", "stackalloc", "string", "struct", "typeof",
            "uint", "ulong", "unchecked", "unsafe", "ushort", "using", "virtual", "bool");
    private static final Set<String> TYPESCRIPT_RESERVED = Set.of("arguments", "debugger", "delete", "eval", "export", "function",
            "in", "let", "typeof", "var", "with", "yield", "await");

    private LanguageSyntax() {
    }

    public static String type(String javaType, Language language) {
        String type = javaType.strip();
        if (language == Language.JAVA) return type;
        if (type.endsWith(ARRAY)) return array(type(type.substring(0, type.length() - ARRAY.length()), language), language);
        if (type.startsWith(LIST) && type.endsWith(">")) return list(type(type.substring(LIST.length(), type.length() - 1), language), language);
        if (NODES.contains(type)) return node(type, language);
        String translated = scalars(language).get(type);
        if (translated == null) throw new ContentException("No " + language.label() + " type for " + type + " in meta.json", null);
        return translated;
    }

    public static String methodName(String javaName, Language language) {
        return switch (language) {
            case PYTHON -> snakeCase(javaName);
            case CSHARP -> Character.toUpperCase(javaName.charAt(0)) + javaName.substring(1);
            default -> javaName;
        };
    }

    public static String paramName(String javaName, Language language) {
        return switch (language) {
            case PYTHON -> escaped(snakeCase(javaName), PYTHON_RESERVED, "", "_");
            case CSHARP -> escaped(javaName, CSHARP_RESERVED, "@", "");
            case TYPESCRIPT -> escaped(javaName, TYPESCRIPT_RESERVED, "", "_");
            case JAVA -> javaName;
        };
    }

    private static String array(String element, Language language) {
        return switch (language) {
            case PYTHON -> "list[" + element + "]";
            case TYPESCRIPT -> element.contains(" ") ? "Array<" + element + ">" : element + ARRAY;
            default -> element + ARRAY;
        };
    }

    private static String list(String element, Language language) {
        return switch (language) {
            case PYTHON -> "list[" + element + "]";
            case CSHARP -> "IList<" + element + ">";
            default -> array(element, language);
        };
    }

    private static String node(String type, Language language) {
        return switch (language) {
            case PYTHON -> type + " | None";
            case TYPESCRIPT -> type + " | null";
            default -> type;
        };
    }

    private static Map<String, String> scalars(Language language) {
        return switch (language) {
            case PYTHON -> PYTHON_TYPES;
            case CSHARP -> CSHARP_TYPES;
            default -> TYPESCRIPT_TYPES;
        };
    }

    private static String snakeCase(String name) {
        return name.replaceAll("(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])", "_").toLowerCase(Locale.ROOT);
    }

    private static String escaped(String name, Set<String> reserved, String prefix, String suffix) {
        return reserved.contains(name) ? prefix + name + suffix : name;
    }
}
