package dev.trace.problem;

import static dev.trace.content.Language.CSHARP;
import static dev.trace.content.Language.JAVA;
import static dev.trace.content.Language.PYTHON;
import static dev.trace.content.Language.TYPESCRIPT;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.trace.common.ContentException;
import dev.trace.content.Language;
import dev.trace.content.ProblemMeta;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class LanguageSyntaxTest {

    @Nested
    class Type {
        @ParameterizedTest
        @CsvSource(delimiter = '|', value = {
                "int                 | int                   | int                   | number",
                "long                | int                   | long                  | number",
                "double              | float                 | double                | number",
                "boolean             | bool                  | bool                  | boolean",
                "char                | str                   | char                  | string",
                "String              | str                   | string                | string",
                "int[]               | list[int]             | int[]                 | number[]",
                "int[][]             | list[list[int]]       | int[][]               | number[][]",
                "char[][]            | list[list[str]]       | char[][]              | string[][]",
                "String[]            | list[str]             | string[]              | string[]",
                "List<Integer>       | list[int]             | IList<int>            | number[]",
                "List<List<Integer>> | list[list[int]]       | IList<IList<int>>     | number[][]",
                "List<String>        | list[str]             | IList<string>         | string[]",
                "List<List<String>>  | list[list[str]]       | IList<IList<string>>  | string[][]",
                "boolean[]           | list[bool]            | bool[]                | boolean[]",
                "char[]              | list[str]             | char[]                | string[]",
                "void                | None                  | void                  | void"
        })
        void followsTheSharedTypeTable(String java, String python, String csharp, String typescript) {
            assertThat(LanguageSyntax.type(java, JAVA)).isEqualTo(java);
            assertThat(LanguageSyntax.type(java, PYTHON)).isEqualTo(python);
            assertThat(LanguageSyntax.type(java, CSHARP)).isEqualTo(csharp);
            assertThat(LanguageSyntax.type(java, TYPESCRIPT)).isEqualTo(typescript);
        }

        @Test
        void keepsNodeClassNamesAndSaysTheyMayBeEmpty() {
            assertThat(LanguageSyntax.type("ListNode", PYTHON)).isEqualTo("ListNode | None");
            assertThat(LanguageSyntax.type("TreeNode", TYPESCRIPT)).isEqualTo("TreeNode | null");
            assertThat(LanguageSyntax.type("Node", CSHARP)).isEqualTo("Node");
        }

        @Test
        void wrapsArraysOfNodesSoTheyStayReadable() {
            assertThat(LanguageSyntax.type("ListNode[]", PYTHON)).isEqualTo("list[ListNode | None]");
            assertThat(LanguageSyntax.type("ListNode[]", CSHARP)).isEqualTo("ListNode[]");
            assertThat(LanguageSyntax.type("ListNode[]", TYPESCRIPT)).isEqualTo("Array<ListNode | null>");
        }

        @Test
        void describesTheOperationsOfADesignProblem() {
            assertThat(LanguageSyntax.type("List<List<Object>>", PYTHON)).isEqualTo("list[list[object]]");
            assertThat(LanguageSyntax.type("List<Object>", CSHARP)).isEqualTo("IList<object>");
            assertThat(LanguageSyntax.type("List<Object>", TYPESCRIPT)).isEqualTo("unknown[]");
        }

        @Test
        void refusesATypeWithNoTranslation() {
            assertThatThrownBy(() -> LanguageSyntax.type("Map<String, Integer>", PYTHON))
                    .isInstanceOf(ContentException.class)
                    .hasMessageContaining("Map<String, Integer>");
        }

        @Test
        void translatesEveryTypeTheProblemsUse() {
            List<String> types = everyType();

            assertThat(types).isNotEmpty();
            for (Language language : Language.values()) {
                assertThat(types).allSatisfy(type -> assertThat(LanguageSyntax.type(type, language)).isNotBlank());
            }
        }
    }

    @Nested
    class MethodName {
        @Test
        void usesSnakeCaseInPython() {
            assertThat(LanguageSyntax.methodName("containsDuplicate", PYTHON)).isEqualTo("contains_duplicate");
            assertThat(LanguageSyntax.methodName("isValidBST", PYTHON)).isEqualTo("is_valid_bst");
            assertThat(LanguageSyntax.methodName("isNStraightHand", PYTHON)).isEqualTo("is_n_straight_hand");
            assertThat(LanguageSyntax.methodName("combinationSum2", PYTHON)).isEqualTo("combination_sum2");
        }

        @Test
        void usesPascalCaseInCSharp() {
            assertThat(LanguageSyntax.methodName("containsDuplicate", CSHARP)).isEqualTo("ContainsDuplicate");
            assertThat(LanguageSyntax.methodName("get", CSHARP)).isEqualTo("Get");
        }

        @Test
        void keepsTheJavaNameInJavaAndTypeScript() {
            assertThat(LanguageSyntax.methodName("containsDuplicate", JAVA)).isEqualTo("containsDuplicate");
            assertThat(LanguageSyntax.methodName("containsDuplicate", TYPESCRIPT)).isEqualTo("containsDuplicate");
        }
    }

    @Nested
    class ParamName {
        @Test
        void usesSnakeCaseOnlyInPython() {
            assertThat(LanguageSyntax.paramName("followerId", PYTHON)).isEqualTo("follower_id");
            assertThat(LanguageSyntax.paramName("followerId", CSHARP)).isEqualTo("followerId");
            assertThat(LanguageSyntax.paramName("followerId", TYPESCRIPT)).isEqualTo("followerId");
        }

        @Test
        void stepsAroundReservedWords() {
            assertThat(LanguageSyntax.paramName("from", PYTHON)).isEqualTo("from_");
            assertThat(LanguageSyntax.paramName("params", CSHARP)).isEqualTo("@params");
            assertThat(LanguageSyntax.paramName("in", TYPESCRIPT)).isEqualTo("in_");
            assertThat(LanguageSyntax.paramName("from", JAVA)).isEqualTo("from");
        }
    }

    private static List<String> everyType() {
        List<String> types = new ArrayList<>();
        for (ProblemMeta meta : RealContent.metas()) {
            signatures(meta).forEach(signature -> {
                types.add(signature.returns());
                signature.params().forEach(param -> types.add(param.type()));
            });
            if (meta.design() != null) meta.design().constructor().params().forEach(param -> types.add(param.type()));
            if (meta.extraInputs() != null) meta.extraInputs().forEach(param -> types.add(param.type()));
        }
        return types.stream().filter(type -> type != null).distinct().toList();
    }

    private static Stream<ProblemMeta.Signature> signatures(ProblemMeta meta) {
        Stream<ProblemMeta.Signature> main = Stream.ofNullable(meta.signature());
        Stream<ProblemMeta.Signature> roundtrip = Stream.ofNullable(meta.roundtrip()).map(ProblemMeta.Roundtrip::signature);
        Stream<ProblemMeta.Signature> design = meta.design() == null ? Stream.empty() : meta.design().methods().stream();
        return Stream.of(main, roundtrip, design).flatMap(s -> s);
    }
}
