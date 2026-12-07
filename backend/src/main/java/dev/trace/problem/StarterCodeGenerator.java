package dev.trace.problem;

import dev.trace.content.Language;
import dev.trace.content.ProblemMeta;
import java.util.List;
import java.util.Objects;
import org.springframework.stereotype.Component;

@Component
public class StarterCodeGenerator {

    public String generate(ProblemMeta meta, Language language) {
        StringBuilder code = new StringBuilder();
        for (String support : Objects.requireNonNullElse(meta.supportClasses(), List.<String>of())) {
            code.append(SupportClassDocs.of(support, language));
        }
        if (meta.isDesign()) return code.append(designClass(meta.design(), language)).toString();
        code.append(StarterSyntax.classOpen(Objects.requireNonNullElse(meta.className(), "Solution"), language));
        code.append(StarterSyntax.method(meta.signature(), language));
        if (meta.roundtrip() != null) code.append('\n').append(StarterSyntax.method(meta.roundtrip().signature(), language));
        return code.append(StarterSyntax.classClose(language)).toString();
    }

    private static String designClass(ProblemMeta.Design design, Language language) {
        StringBuilder code = new StringBuilder(StarterSyntax.classOpen(design.className(), language)).append('\n');
        code.append(StarterSyntax.constructor(design.className(), design.constructor().params(), language));
        for (ProblemMeta.Signature method : design.methods()) code.append('\n').append(StarterSyntax.method(method, language));
        return code.append(StarterSyntax.classClose(language)).toString();
    }
}
