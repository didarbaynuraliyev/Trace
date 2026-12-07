package dev.trace.problem;

import dev.trace.content.Language;
import dev.trace.content.ProblemMeta;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

final class StarterSyntax {
    private static final String BODY = " {\n        \n    }\n";
    private static final String PYTHON_BODY = ":\n        pass\n";

    private StarterSyntax() {
    }

    static String classOpen(String name, Language language) {
        return switch (language) {
            case PYTHON -> "class " + name + ":\n";
            case CSHARP -> "public class " + name + " {\n";
            default -> "class " + name + " {\n";
        };
    }

    static String classClose(Language language) {
        return language == Language.PYTHON ? "" : "}\n";
    }

    static String constructor(String className, List<ProblemMeta.Param> params, Language language) {
        return switch (language) {
            case PYTHON -> "    def __init__(" + pythonParams(params) + ")" + PYTHON_BODY;
            case TYPESCRIPT -> "    constructor(" + params(params, language) + ")" + BODY;
            default -> "    public " + className + "(" + params(params, language) + ")" + BODY;
        };
    }

    static String method(ProblemMeta.Signature signature, Language language) {
        String name = LanguageSyntax.methodName(signature.method(), language);
        String returns = LanguageSyntax.type(Objects.requireNonNullElse(signature.returns(), "void"), language);
        return switch (language) {
            case PYTHON -> "    def " + name + "(" + pythonParams(signature.params()) + ") -> " + returns + PYTHON_BODY;
            case TYPESCRIPT -> "    " + name + "(" + params(signature.params(), language) + "): " + returns + BODY;
            default -> "    public " + returns + " " + name + "(" + params(signature.params(), language) + ")" + BODY;
        };
    }

    private static String pythonParams(List<ProblemMeta.Param> params) {
        return Stream.concat(Stream.of("self"), params.stream().map(p -> param(p, Language.PYTHON))).collect(Collectors.joining(", "));
    }

    private static String params(List<ProblemMeta.Param> params, Language language) {
        return params.stream().map(p -> param(p, language)).collect(Collectors.joining(", "));
    }

    private static String param(ProblemMeta.Param param, Language language) {
        String name = LanguageSyntax.paramName(param.name(), language);
        String type = LanguageSyntax.type(param.type(), language);
        return switch (language) {
            case PYTHON, TYPESCRIPT -> name + ": " + type;
            default -> type + " " + name;
        };
    }
}
