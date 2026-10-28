package dev.trace.content;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;
import tools.jackson.databind.JsonNode;

@JsonIgnoreProperties(ignoreUnknown = true)
public record TestsFile(List<TestCase> examples, List<TestCase> hidden) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TestCase(JsonNode input, JsonNode expected, String explanation) {
    }
}
