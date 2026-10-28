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

    @Nested
    class Generate {
        @Test
        void buildsMethodFromSignature() {
            Signature signature = new Signature("twoSum", List.of(new Param("nums", "int[]"), new Param("target", "int")), "int[]");
            ProblemMeta meta = new ProblemMeta(null, null, signature, null, null, null, null, null);

            assertThat(generator.generate(meta)).isEqualTo("""
                    class Solution {
                        public int[] twoSum(int[] nums, int target) {
                           \s
                        }
                    }
                    """);
        }

        @Test
        void includesBothRoundtripMethods() {
            Signature encode = new Signature("encode", List.of(new Param("strs", "List<String>")), "String");
            Signature decode = new Signature("decode", List.of(new Param("s", "String")), "List<String>");
            ProblemMeta meta = new ProblemMeta(null, null, encode, "roundtrip", new ProblemMeta.Roundtrip(decode), null, null, null);

            String code = generator.generate(meta);

            assertThat(code).contains("public String encode(List<String> strs)").contains("public List<String> decode(String s)");
        }

        @Test
        void documentsSupportClasses() {
            Signature signature = new Signature("reverseList", List.of(new Param("head", "ListNode")), "ListNode");
            ProblemMeta meta = new ProblemMeta(null, null, signature, null, null, null, List.of("ListNode"), null);

            assertThat(generator.generate(meta)).startsWith("/*\n * class ListNode {");
        }
    }
}
