package dev.trace.content;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.trace.common.BadRequestException;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class LanguageTest {

    @Nested
    class Of {
        @Test
        void readsEveryLanguageByItsId() {
            assertThat(List.of("java", "python", "csharp", "typescript")).map(Language::of)
                    .containsExactly(Language.JAVA, Language.PYTHON, Language.CSHARP, Language.TYPESCRIPT);
        }

        @Test
        void meansJavaWhenNoLanguageIsGiven() {
            assertThat(Language.of(null)).isEqualTo(Language.JAVA);
            assertThat(Language.of("")).isEqualTo(Language.JAVA);
            assertThat(Language.of("  ")).isEqualTo(Language.JAVA);
        }

        @Test
        void refusesALanguageItDoesNotKnow() {
            assertThatThrownBy(() -> Language.of("cobol"))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessage("Unknown language. Choose java, python, csharp or typescript.");
            assertThatThrownBy(() -> Language.of("Python")).isInstanceOf(BadRequestException.class);
        }
    }

    @Nested
    class FileName {
        @Test
        void namesTheUserFileTheWayEachLanguageDoes() {
            assertThat(Language.values()).extracting(Language::fileName)
                    .containsExactly("Solution.java", "solution.py", "Solution.cs", "solution.ts");
        }
    }

    @Nested
    class ProjectRoot {
        private final Path problem = Path.of("content/problems/pool");

        @Test
        void keepsJavaProjectsAtTheTopOfTheProblem() {
            assertThat(Language.JAVA.projectRoot(problem)).isEqualTo(problem);
        }

        @Test
        void keepsOtherLanguagesInAFolderNamedAfterThem() {
            assertThat(Language.PYTHON.projectRoot(problem)).isEqualTo(problem.resolve("python"));
            assertThat(Language.TYPESCRIPT.projectRoot(problem)).isEqualTo(problem.resolve("typescript"));
        }
    }

    @Nested
    class IsSourceFile {
        @Test
        void acceptsOnlyTheLanguagesOwnFiles() {
            assertThat(Language.JAVA.isSourceFile("Pool.java")).isTrue();
            assertThat(Language.PYTHON.isSourceFile("test_pool.py")).isTrue();
            assertThat(Language.CSHARP.isSourceFile("PoolTests.cs")).isTrue();
            assertThat(Language.TYPESCRIPT.isSourceFile("pool.test.ts")).isTrue();
            assertThat(Language.PYTHON.isSourceFile("Pool.java")).isFalse();
            assertThat(Language.JAVA.isSourceFile("notes.md")).isFalse();
        }

        @Test
        void refusesNamesThatLeaveTheFolder() {
            assertThat(Language.PYTHON.isSourceFile("../pool.py")).isFalse();
            assertThat(Language.JAVA.isSourceFile("a/Pool.java")).isFalse();
            assertThat(Language.TYPESCRIPT.isSourceFile(".hidden.ts")).isFalse();
        }
    }
}
