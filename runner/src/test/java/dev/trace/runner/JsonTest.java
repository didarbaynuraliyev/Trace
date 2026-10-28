package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class JsonTest {

    @Nested
    class Parse {
        @Test
        void readsNestedStructuresWithLongsAndDoubles() {
            Object v = Json.parse("{\"a\": [1, -2, 3.5], \"b\": {\"c\": null, \"d\": true}}");
            Map<String, Object> inner = new LinkedHashMap<>();
            inner.put("c", null);
            inner.put("d", true);
            assertEquals(Map.of("a", List.of(1L, -2L, 3.5), "b", inner), v);
        }

        @Test
        void decodesEscapes() {
            assertEquals("a\"b\\c\nd é", Json.parse("\"a\\\"b\\\\c\\nd \\u00e9\""));
        }

        @Test
        void rejectsTrailingGarbage() {
            assertThrows(JsonException.class, () -> Json.parse("[1, 2] x"));
        }

        @Test
        void rejectsUnterminatedArray() {
            assertThrows(JsonException.class, () -> Json.parse("[1, 2"));
        }
    }

    @Nested
    class Write {
        @Test
        void writesCompactJson() {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("x", Arrays.asList(1, null, "q\""));
            m.put("y", new int[] {4, 5});
            assertEquals("{\"x\":[1,null,\"q\\\"\"],\"y\":[4,5]}", Json.write(m));
        }

        @Test
        void roundTripsThroughParse() {
            String text = "{\"nums\":[2,7,11],\"target\":9,\"name\":\"two sum\"}";
            assertEquals(text, Json.write(Json.parse(text)));
        }

        @Test
        void keepsScalarListsOnOneLineWhenPretty() {
            assertEquals("{\"nums\": [1, 2]}\n", Json.writePretty(Map.of("nums", List.of(1, 2))));
        }
    }
}
