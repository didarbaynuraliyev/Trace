package dev.trace.problem;

import static org.assertj.core.api.Assertions.assertThat;

import dev.trace.content.Language;
import dev.trace.content.ProblemMeta;
import dev.trace.content.ProblemMeta.Param;
import dev.trace.content.ProblemMeta.Signature;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class StarterCodeGeneratorTest {
    private static final Signature TWO_SUM = new Signature("twoSum", List.of(new Param("nums", "int[]"), new Param("target", "int")), "int[]");
    private static final Signature REVERSE = new Signature("reverseList", List.of(new Param("head", "ListNode")), "ListNode");
    private static final Signature ENCODE = new Signature("serialize", List.of(new Param("root", "TreeNode")), "String");
    private static final Signature DECODE = new Signature("deserialize", List.of(new Param("data", "String")), "TreeNode");
    private static final ProblemMeta.Design KTH_LARGEST = new ProblemMeta.Design("KthLargest",
            new ProblemMeta.Ctor(List.of(new Param("k", "int"), new Param("nums", "int[]"))),
            List.of(new Signature("add", List.of(new Param("val", "int")), "int"),
                    new Signature("getMin", List.of(), "void")));

    private final StarterCodeGenerator generator = new StarterCodeGenerator();

    private static ProblemMeta meta(Signature signature, String kind, ProblemMeta.Roundtrip roundtrip, List<String> support,
                                    String className, ProblemMeta.Design design) {
        return new ProblemMeta(null, null, signature, kind, roundtrip, null, support, null, className, design,
                null, null, null, null, null, null, null, null, null);
    }

    private static ProblemMeta function(Signature signature) {
        return meta(signature, null, null, null, null, null);
    }

    private static ProblemMeta codec() {
        return meta(ENCODE, "roundtrip", new ProblemMeta.Roundtrip(DECODE), List.of("TreeNode"), "Codec", null);
    }

    private static ProblemMeta design() {
        return meta(null, "design", null, null, null, KTH_LARGEST);
    }

    @Nested
    class Generate {
        @Test
        void buildsMethodFromSignature() {
            assertThat(generator.generate(function(TWO_SUM), Language.JAVA)).isEqualTo("""
                    class Solution {
                        public int[] twoSum(int[] nums, int target) {
                           \s
                        }
                    }
                    """);
        }

        @Test
        void includesBothRoundtripMethodsInTheNamedClass() {
            String code = generator.generate(codec(), Language.JAVA);

            assertThat(code).contains("class Codec {").contains("public String serialize(TreeNode root)")
                    .contains("public TreeNode deserialize(String data)");
        }

        @Test
        void documentsSupportClasses() {
            ProblemMeta meta = meta(REVERSE, null, null, List.of("ListNode"), null, null);

            assertThat(generator.generate(meta, Language.JAVA)).startsWith("/*\n * class ListNode {");
        }

        @Test
        void buildsDesignClassWithConstructorAndMethods() {
            ProblemMeta.Design design = new ProblemMeta.Design("MinStack", new ProblemMeta.Ctor(List.of()), List.of(
                    new Signature("push", List.of(new Param("val", "int")), "void"),
                    new Signature("getMin", List.of(), "int")));

            String code = generator.generate(meta(null, "design", null, null, null, design), Language.JAVA);

            assertThat(code).startsWith("class MinStack {").contains("public MinStack() {")
                    .contains("public void push(int val) {").contains("public int getMin() {");
        }

        @Test
        void writesAStarterForEveryProblemInEveryLanguage() {
            List<ProblemMeta> functions = RealContent.metas().stream().filter(meta -> !meta.isProject()).toList();

            assertThat(functions).isNotEmpty();
            for (Language language : Language.values()) {
                assertThat(functions).allSatisfy(meta -> assertThat(generator.generate(meta, language)).isNotBlank());
            }
        }

        @Nested
        class InPython {
            @Test
            void writesAnInstanceMethodInSnakeCase() {
                assertThat(generator.generate(function(TWO_SUM), Language.PYTHON)).isEqualTo("""
                        class Solution:
                            def two_sum(self, nums: list[int], target: int) -> list[int]:
                                pass
                        """);
            }

            @Test
            void showsTheNodeClassAsAComment() {
                ProblemMeta meta = meta(REVERSE, null, null, List.of("ListNode"), null, null);

                assertThat(generator.generate(meta, Language.PYTHON)).isEqualTo("""
                        # class ListNode:
                        #     def __init__(self, val: int):
                        #         self.val = val
                        #         self.next: ListNode | None = None

                        class Solution:
                            def reverse_list(self, head: ListNode | None) -> ListNode | None:
                                pass
                        """);
            }

            @Test
            void keepsTheDesignClassNameWithAConstructor() {
                assertThat(generator.generate(design(), Language.PYTHON)).isEqualTo("""
                        class KthLargest:

                            def __init__(self, k: int, nums: list[int]):
                                pass

                            def add(self, val: int) -> int:
                                pass

                            def get_min(self) -> None:
                                pass
                        """);
            }

            @Test
            void writesBothRoundtripMethods() {
                assertThat(generator.generate(codec(), Language.PYTHON))
                        .contains("class Codec:\n")
                        .contains("    def serialize(self, root: TreeNode | None) -> str:\n        pass\n\n")
                        .contains("    def deserialize(self, data: str) -> TreeNode | None:\n        pass\n");
            }
        }

        @Nested
        class InCSharp {
            @Test
            void writesAPublicMethodInPascalCase() {
                assertThat(generator.generate(function(TWO_SUM), Language.CSHARP)).isEqualTo("""
                        public class Solution {
                            public int[] TwoSum(int[] nums, int target) {
                               \s
                            }
                        }
                        """);
            }

            @Test
            void showsTheNodeClassAsAComment() {
                ProblemMeta meta = meta(REVERSE, null, null, List.of("ListNode"), null, null);

                assertThat(generator.generate(meta, Language.CSHARP))
                        .startsWith("/*\n * public class ListNode {\n *     public int val;\n *     public ListNode next;\n")
                        .contains("public ListNode ReverseList(ListNode head) {");
            }

            @Test
            void keepsTheDesignClassNameWithAConstructor() {
                assertThat(generator.generate(design(), Language.CSHARP)).isEqualTo("""
                        public class KthLargest {

                            public KthLargest(int k, int[] nums) {
                               \s
                            }

                            public int Add(int val) {
                               \s
                            }

                            public void GetMin() {
                               \s
                            }
                        }
                        """);
            }
        }

        @Nested
        class InTypeScript {
            @Test
            void writesAMethodWithTypedParameters() {
                assertThat(generator.generate(function(TWO_SUM), Language.TYPESCRIPT)).isEqualTo("""
                        class Solution {
                            twoSum(nums: number[], target: number): number[] {
                               \s
                            }
                        }
                        """);
            }

            @Test
            void showsTheNodeClassAsAComment() {
                ProblemMeta meta = meta(REVERSE, null, null, List.of("ListNode"), null, null);

                assertThat(generator.generate(meta, Language.TYPESCRIPT))
                        .startsWith("/*\n * class ListNode {\n *     val: number;\n *     next: ListNode | null = null;\n")
                        .contains("reverseList(head: ListNode | null): ListNode | null {");
            }

            @Test
            void keepsTheDesignClassNameWithAConstructor() {
                assertThat(generator.generate(design(), Language.TYPESCRIPT)).isEqualTo("""
                        class KthLargest {

                            constructor(k: number, nums: number[]) {
                               \s
                            }

                            add(val: number): number {
                               \s
                            }

                            getMin(): void {
                               \s
                            }
                        }
                        """);
            }
        }
    }
}
