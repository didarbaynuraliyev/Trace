package dev.trace.problem;

import dev.trace.content.ProblemMeta;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class StarterCodeGenerator {
    private static final Map<String, String> SUPPORT_DOCS = Map.of(
            "ListNode", """
                    /*
                     * class ListNode {
                     *     int val;
                     *     ListNode next;
                     *     ListNode(int val) { this.val = val; }
                     * }
                     */
                    """,
            "TreeNode", """
                    /*
                     * class TreeNode {
                     *     int val;
                     *     TreeNode left, right;
                     *     TreeNode(int val) { this.val = val; }
                     * }
                     */
                    """);

    public String generate(ProblemMeta meta) {
        StringBuilder code = new StringBuilder();
        for (String support : Objects.requireNonNullElse(meta.supportClasses(), List.<String>of())) {
            code.append(SUPPORT_DOCS.getOrDefault(support, ""));
        }
        code.append("class Solution {\n").append(method(meta.signature()));
        if (meta.roundtrip() != null) code.append('\n').append(method(meta.roundtrip().signature()));
        return code.append("}\n").toString();
    }

    private static String method(ProblemMeta.Signature signature) {
        String params = signature.params().stream()
                .map(p -> p.type() + " " + p.name())
                .collect(Collectors.joining(", "));
        return "    public " + signature.returns() + " " + signature.method() + "(" + params + ") {\n"
                + "        \n"
                + "    }\n";
    }
}
