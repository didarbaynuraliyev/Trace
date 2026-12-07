package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.file.Path;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class LanguageTest {

    @Nested
    class Of {
        @Test
        void defaultsToJavaWhenTheJobNamesNoLanguage() {
            assertEquals(Language.JAVA, Language.of(null));
        }

        @Test
        void readsTheLanguageId() {
            assertEquals(Language.PYTHON, Language.of("python"));
            assertEquals(Language.JAVA, Language.of("java"));
            assertEquals(Language.TYPESCRIPT, Language.of("typescript"));
        }

        @Test
        void readsCSharp() {
            assertEquals(Language.CSHARP, Language.of("csharp"));
        }

        @Test
        void rejectsALanguageThisRunnerCannotJudge() {
            assertThrows(UnsupportedLanguageException.class, () -> Language.of("cobol"));
        }
    }

    @Nested
    class OfFile {
        @Test
        void picksTheLanguageFromTheFileName() {
            assertEquals(Language.JAVA, Language.ofFile(Path.of("/tmp/SlowSolution.java")));
            assertEquals(Language.PYTHON, Language.ofFile(Path.of("/tmp/slow_solution.py")));
            assertEquals(Language.TYPESCRIPT, Language.ofFile(Path.of("/tmp/slow-solution.ts")));
        }

        @Test
        void picksCSharpFromItsExtension() {
            assertEquals(Language.CSHARP, Language.ofFile(Path.of("/tmp/SlowSolution.cs")));
        }

        @Test
        void rejectsOtherFiles() {
            assertThrows(UnsupportedLanguageException.class, () -> Language.ofFile(Path.of("notes.txt")));
        }
    }

    @Nested
    class Scale {
        @Test
        void keepsJavaLimitsAsTheyAre() {
            assertEquals(2000, Language.JAVA.scale(2000));
            assertEquals(1, Language.JAVA.scale(1));
        }

        @Test
        void givesPythonMoreTime() {
            assertTrue(Language.PYTHON.scale(2000) > 2000);
        }

        @Test
        void givesTypeScriptMoreTimeThanJavaButLessThanPython() {
            assertTrue(Language.TYPESCRIPT.scale(2000) > 2000);
            assertTrue(Language.TYPESCRIPT.scale(2000) < Language.PYTHON.scale(2000));
        }

        @Test
        void givesCSharpMoreTimeThanJavaAndLessThanPython() {
            assertTrue(Language.CSHARP.scale(2000) > 2000);
            assertTrue(Language.CSHARP.scale(2000) < Language.PYTHON.scale(2000));
        }
    }

    @Nested
    class Files {
        @Test
        void namesTheUsersFile() {
            assertEquals("Solution.java", Language.JAVA.userFile());
            assertEquals("solution.py", Language.PYTHON.userFile());
            assertEquals("solution.ts", Language.TYPESCRIPT.userFile());
        }

        @Test
        void keepsJavaProjectsAtTheTopAndOtherLanguagesInTheirOwnFolder() {
            Path problem = Path.of("content/problems/load-balancer");
            assertEquals(problem, Language.JAVA.projectRoot(problem));
            assertEquals(problem.resolve("python"), Language.PYTHON.projectRoot(problem));
            assertEquals(problem.resolve("typescript"), Language.TYPESCRIPT.projectRoot(problem));
        }

        @Test
        void keepsCSharpFilesInTheirOwnFolder() {
            Path problem = Path.of("content/problems/load-balancer");
            assertEquals("Solution.cs", Language.CSHARP.userFile());
            assertEquals(problem.resolve("csharp"), Language.CSHARP.projectRoot(problem));
        }
    }
}
