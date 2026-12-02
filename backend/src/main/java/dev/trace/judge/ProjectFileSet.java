package dev.trace.judge;

import dev.trace.common.BadRequestException;
import dev.trace.content.ProblemContent;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

@Component
@RequiredArgsConstructor
public class ProjectFileSet {
    static final int MAX_TOTAL_LENGTH = 80_000;

    private final ObjectMapper mapper;

    public Map<String, String> validated(ProblemContent problem, Map<String, String> files) {
        List<String> names = problem.project().starterNames();
        if (files == null || !new HashSet<>(names).equals(files.keySet())) {
            throw new BadRequestException("Send exactly these files: " + String.join(", ", names));
        }
        Map<String, String> ordered = new LinkedHashMap<>();
        long total = 0;
        for (String name : names) {
            String content = Objects.requireNonNullElse(files.get(name), "");
            total += content.length();
            ordered.put(name, content);
        }
        if (total > MAX_TOTAL_LENGTH) throw new BadRequestException("The code is too long");
        if (ordered.values().stream().allMatch(String::isBlank)) throw new BadRequestException("Write some code first");
        return ordered;
    }

    public String asCode(Map<String, String> files) {
        return mapper.writeValueAsString(files);
    }
}
