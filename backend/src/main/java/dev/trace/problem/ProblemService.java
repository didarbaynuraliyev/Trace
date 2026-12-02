package dev.trace.problem;

import dev.trace.content.ContentRepository;
import dev.trace.content.ProblemContent;
import dev.trace.content.ProblemMeta;
import dev.trace.content.RoadmapFile;
import dev.trace.problem.dto.CategoryResponse;
import dev.trace.problem.dto.ProblemDetailResponse;
import dev.trace.problem.dto.ProblemSummaryResponse;
import dev.trace.problem.dto.RoadmapResponse;
import dev.trace.problem.dto.StatsResponse;
import dev.trace.progress.ProgressRecord;
import dev.trace.progress.ProgressService;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ProblemService {
    private final ContentRepository content;
    private final ProgressService progressService;
    private final StarterCodeGenerator starters;

    public RoadmapResponse roadmap() {
        Map<String, ProgressRecord> progress = progressService.all();
        List<CategoryResponse> categories = new ArrayList<>();
        int number = 0;
        for (RoadmapFile.Category category : content.roadmap().categories()) {
            List<ProblemSummaryResponse> problems = new ArrayList<>();
            for (RoadmapFile.Entry entry : category.problems()) {
                number++;
                ProblemMeta meta = content.meta(entry.slug()).orElse(null);
                problems.add(ProblemMapper.toSummary(number, entry, meta, progress.get(entry.slug())));
            }
            categories.add(ProblemMapper.toCategory(category, problems));
        }
        return new RoadmapResponse(categories, stats(categories, progress));
    }

    public ProblemDetailResponse detail(String slug) {
        ProblemContent problem = content.load(slug);
        List<RoadmapFile.Entry> available = content.roadmap().categories().stream()
                .flatMap(c -> c.problems().stream())
                .filter(e -> content.isAvailable(e.slug()))
                .toList();
        int index = available.stream().map(RoadmapFile.Entry::slug).toList().indexOf(slug);
        String starter = problem.isProject() ? "" : starters.generate(problem.meta());
        return ProblemMapper.toDetail(problem, starter,
                ProblemMapper.toNeighbor(index > 0 ? available.get(index - 1) : null),
                ProblemMapper.toNeighbor(index + 1 < available.size() ? available.get(index + 1) : null));
    }

    private static StatsResponse stats(List<CategoryResponse> categories, Map<String, ProgressRecord> progress) {
        List<ProblemSummaryResponse> all = categories.stream().flatMap(c -> c.problems().stream()).toList();
        return new StatsResponse(
                all.size(),
                count(all, ProblemSummaryResponse::available),
                count(all, p -> ProgressRecord.SOLVED.equals(p.status())),
                count(all, ProblemSummaryResponse::solvedClean),
                count(all, p -> ProgressRecord.ATTEMPTED.equals(p.status())),
                progress.values().stream().mapToLong(ProgressRecord::timeSpentSec).sum());
    }

    private static int count(List<ProblemSummaryResponse> problems, java.util.function.Predicate<ProblemSummaryResponse> filter) {
        return (int) problems.stream().filter(filter).count();
    }
}
