package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class TypesTest {
    private final ClassLoader loader = getClass().getClassLoader();

    @Nested
    class FromJson {
        @Test
        void convertsPrimitiveArrays() {
            Object v = Types.fromJson(List.of(1L, 2L, 3L), "int[]", loader);
            assertArrayEquals(new int[] {1, 2, 3}, (int[]) v);
        }

        @Test
        void convertsCharGrids() {
            Object v = Types.fromJson(List.of(List.of("a", "b"), List.of(".", "c")), "char[][]", loader);
            assertArrayEquals(new char[][] {{'a', 'b'}, {'.', 'c'}}, (char[][]) v);
        }

        @Test
        void convertsNestedLists() {
            Object v = Types.fromJson(List.of(List.of(1L), List.of()), "List<List<Integer>>", loader);
            assertEquals(List.of(List.of(1), List.of()), v);
        }

        @Test
        void rejectsIntegersOutsideIntRange() {
            assertThrows(InvalidInputException.class, () -> Types.fromJson(3_000_000_000L, "int", loader));
        }

        @Test
        void rejectsWrongShape() {
            assertThrows(InvalidInputException.class, () -> Types.fromJson("abc", "int[]", loader));
        }
    }

    @Nested
    class ToJson {
        @Test
        void convertsArraysAndCharacters() {
            assertEquals(List.of(List.of("x", "y")), Types.toJson(new char[][] {{'x', 'y'}}));
        }

        @Test
        void widensIntegersToLongs() {
            assertEquals(List.of(1L, 2L), Types.toJson(List.of(1, 2)));
        }
    }

    @Nested
    class Preview {
        @Test
        void truncatesLongLists() {
            List<Long> big = java.util.stream.LongStream.range(0, 100).boxed().toList();
            List<?> shown = (List<?>) Types.preview(big, 10);
            assertEquals(11, shown.size());
            assertEquals("… 90 more", shown.get(10));
        }
    }
}
