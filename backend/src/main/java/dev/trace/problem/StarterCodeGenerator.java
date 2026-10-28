package dev.trace.problem;

import dev.trace.content.ProblemMeta;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

@Component
public class StarterCodeGenerator {
    private static final String BODY = " {\n        \n    }\n";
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
                    """,
            "RandomNode", """
                    /*
                     * class Node {
                     *     int val;
                     *     Node next, random;
                     *     Node(int val) { this.val = val; }
                     * }
                     */
                    """,
            "GraphNode", """
                    /*
                     * class Node {
                     *     int val;
                     *     List<Node> neighbors;
                     *     Node(int val) { this.val = val; this.neighbors = new ArrayList<>(); }
                     * }
                     */
                    """);

    public String generate(ProblemMeta meta) {
        StringBuilder code = new StringBuilder();
        for (String support : Objects.requireNonNullElse(meta.supportClasses(), List.<String>of())) {
            code.append(SUPPORT_DOCS.getOrDefault(support, ""));
        }
        if (meta.isDesign()) return code.append(designClass(meta.design())).toString();
        code.append("class ").append(Objects.requireNonNullElse(meta.className(), "Solution")).append(" {\n");
        code.append(method(meta.signature()));
        if (meta.roundtrip() != null) code.append('\n').append(method(meta.roundtrip().signature()));
        return code.append("}\n").toString();
    }

    private static String designClass(ProblemMeta.Design design) {
        StringBuilder code = new StringBuilder("class ").append(design.className()).append(" {\n\n");
        code.append("    public ").append(design.className()).append('(').append(params(design.constructor().params())).append(')').append(BODY);
        for (ProblemMeta.Signature method : design.methods()) code.append('\n').append(method(method));
        return code.append("}\n").toString();
    }

    private static String method(ProblemMeta.Signature signature) {
        String returns = Objects.requireNonNullElse(signature.returns(), "void");
        return "    public " + returns + " " + signature.method() + "(" + params(signature.params()) + ")" + BODY;
    }

    private static String params(List<ProblemMeta.Param> params) {
        return params.stream().map(p -> p.type() + " " + p.name()).collect(Collectors.joining(", "));
    }
}
