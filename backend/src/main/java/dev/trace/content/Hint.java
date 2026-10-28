package dev.trace.content;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record Hint(String title, String body, Visual visual) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Visual(Integer example, String until, String caption) {
    }
}
