package dev.trace.problem;

import static org.assertj.core.api.Assertions.assertThat;

import dev.trace.content.ProblemMeta;
import dev.trace.content.ProblemMeta.Param;
import dev.trace.content.ProblemMeta.Signature;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class StarterCodeGeneratorTest {
    private final StarterCodeGenerator generator = new StarterCodeGenerator();

    private static ProblemMeta meta(Signature signature, String kind, ProblemMeta.Roundtrip roundtrip, List<String> support,
                                    String className, ProblemMeta.Design design) {
        return new ProblemMeta(null, null, signature, kind, roundtrip, null, support, null, className, design,
                null, null, null, null, null, null, null, null, null);
    }

    @Nested
    class Generate {
        @Test
        void buildsMethodFromSignature() {
            Signature signature = new Signature("twoSum", List.of(new Param("nums", "int[]"), new Param("target", "int")), "int[]");

            assertThat(generator.generate(meta(signature, null, null, null, null, null))).isEqualTo("""
                    class Solution {
                        public int[] twoSum(int[] nums, int target) {
                           \s
                        }
                    }
                    """);
        }

        @Test
        void includesBothRoundtripMethodsInTheNamedClass() {
            Signature encode = new Signature("serialize", List.of(new Param("root", "TreeNode")), "String");
            Signature decode = new Signature("deserialize", List.of(new Param("data", "String")), "TreeNode");
            ProblemMeta meta = meta(encode, "roundtrip", new ProblemMeta.Roundtrip(decode), List.of("TreeNode"), "Codec", null);

            String code = generator.generate(meta);

            assertThat(code).contains("class Codec {").contains("public String serialize(TreeNode root)")
                    .contains("public TreeNode deserialize(String data)");
        }

        @Test
        void documentsSupportClasses() {
            Signature signature = new Signature("reverseList", List.of(new Param("head", "ListNode")), "ListNode");

            assertThat(generator.generate(meta(signature, null, null, List.of("ListNode"), null, null))).startsWith("/*\n * class ListNode {");
        }

        @Test
        void buildsDesignClassWithConstructorAndMethods() {
            ProblemMeta.Design design = new ProblemMeta.Design("MinStack", new ProblemMeta.Ctor(List.of()), List.of(
                    new Signature("push", List.of(new Param("val", "int")), "void"),
                    new Signature("getMin", List.of(), "int")));

            String code = generator.generate(meta(null, "design", null, null, null, design));

            assertThat(code).startsWith("class MinStack {").contains("public MinStack() {")
                    .contains("public void push(int val) {").contains("public int getMin() {");
        }
    }
}
