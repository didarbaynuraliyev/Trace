package dev.trace.problem;

import dev.trace.problem.dto.ProblemDetailResponse;
import dev.trace.problem.dto.RoadmapResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProblemController {
    private final ProblemService problemService;

    @GetMapping("/roadmap")
    public RoadmapResponse roadmap() {
        return problemService.roadmap();
    }

    @GetMapping("/problems/{slug}")
    public ProblemDetailResponse problem(@PathVariable String slug) {
        return problemService.detail(slug);
    }
}
