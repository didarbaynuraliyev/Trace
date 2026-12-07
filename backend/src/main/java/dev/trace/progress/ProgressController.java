package dev.trace.progress;

import dev.trace.progress.dto.AttemptResponse;
import dev.trace.progress.dto.ProgressResponse;
import dev.trace.progress.dto.ProgressUpdateRequest;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/problems/{slug}")
@RequiredArgsConstructor
public class ProgressController {
    private final ProgressService progressService;

    @GetMapping("/progress")
    public ProgressResponse progress(@PathVariable String slug, @RequestParam(required = false) String language) {
        return progressService.get(slug, language);
    }

    @PutMapping("/progress")
    public ProgressResponse update(@PathVariable String slug, @RequestParam(required = false) String language,
                                   @RequestBody ProgressUpdateRequest request) {
        return progressService.update(slug, language, request);
    }

    @GetMapping("/attempts")
    public List<AttemptResponse> attempts(@PathVariable String slug, @RequestParam(required = false) String language) {
        return progressService.attempts(slug, language);
    }
}
