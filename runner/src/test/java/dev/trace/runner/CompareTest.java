package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class CompareTest {

    @Nested
    class Matches {
        @Test
        void exactModeRespectsOrder() {
            assertTrue(Compare.matches(List.of(1L, 2L), List.of(1L, 2L), "exact"));
            assertFalse(Compare.matches(List.of(1L, 2L), List.of(2L, 1L), "exact"));
        }

        @Test
        void unorderedModeIgnoresTopLevelOrderOnly() {
            assertTrue(Compare.matches(List.of(1L, 2L), List.of(2L, 1L), "unordered"));
            assertFalse(Compare.matches(List.of(List.of(1L, 2L)), List.of(List.of(2L, 1L)), "unordered"));
        }

        @Test
        void unorderedDeepModeIgnoresOrderAtEveryLevel() {
            Object expected = List.of(List.of("eat", "tea"), List.of("bat"));
            Object actual = List.of(List.of("bat"), List.of("tea", "eat"));
            assertTrue(Compare.matches(expected, actual, "unordered-deep"));
        }

        @Test
        void unorderedModeStillCountsDuplicates() {
            assertFalse(Compare.matches(List.of(1L, 1L, 2L), List.of(1L, 2L, 2L), "unordered"));
        }

        @Test
        void decimalsCompareWithTolerance() {
            assertTrue(Compare.matches(2.5, 2.500001, "exact"));
            assertFalse(Compare.matches(2.5, 2.51, "exact"));
        }

        @Test
        void nullOnlyEqualsNull() {
            assertTrue(Compare.matches(null, null, "exact"));
            assertFalse(Compare.matches(List.of(), null, "exact"));
        }
    }
}
