package dev.trace.content;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record RoadmapFile(List<Category> categories) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Category(String id, String title, String summary, List<Entry> problems) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Entry(String slug, String title, String difficulty) {
    }
}
