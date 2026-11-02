package dev.trace.problem;

import static org.assertj.core.api.Assertions.assertThat;

import dev.trace.content.ApproachContent;
import dev.trace.content.ProblemContent;
import dev.trace.content.ProblemMeta;
import dev.trace.content.RoadmapFile;
import dev.trace.content.TestsFile;
import dev.trace.problem.dto.ProblemDetailResponse;
import dev.trace.problem.dto.ProblemSummaryResponse;
import dev.trace.progress.ProgressRecord;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

class ProblemMapperTest {

    @Nested
    class ToSummary {

        @Test
        void marksAProblemWithFilesAsAvailableAndKeepsItsApproachCount() {
            ProblemSummaryResponse summary = ProblemMapper.toSummary(3, ENTRY, 3, null);

            assertThat(summary.available()).isTrue();
            assertThat(summary.approaches()).isEqualTo(3);
            assertThat(summary.status()).isEqualTo(ProgressRecord.NEW);
        }

        @Test
        void treatsZeroApproachesAsNotAvailableYet() {
            ProblemSummaryResponse summary = ProblemMapper.toSummary(3, ENTRY, 0, null);

            assertThat(summary.available()).isFalse();
            assertThat(summary.approaches()).isZero();
        }
    }

    @Nested
    class ToDetail {

        @Test
        void mapsBestApproachAndAlternativesWithTheirCode() {
            ProblemMeta.Approach brute = new ProblemMeta.Approach("brute-force", "Brute force", "O(n²)", "O(1)", true, null, "Too slow");
            ProblemMeta.Approach sort = new ProblemMeta.Approach("sort", "Sort", "O(n log n)", "O(n)", null, true, "Log factor");
            ProblemMeta meta = meta(List.of(brute, sort), new ProblemMeta.Best("Hash map", "One pass"));
            List<ApproachContent> approaches = List.of(
                    new ApproachContent(brute, "class A {}", "## How it works"),
                    new ApproachContent(sort, "class B {}", "## How it works too"));

            ProblemDetailResponse.Solution solution = detail(meta, approaches).solution();

            assertThat(solution.bestTitle()).isEqualTo("Hash map");
            assertThat(solution.bestWhy()).isEqualTo("One pass");
            assertThat(solution.code()).isEqualTo("class Best {}");
            assertThat(solution.approaches()).extracting(ProblemDetailResponse.Approach::id).containsExactly("brute-force", "sort");
            assertThat(solution.approaches().get(0).tle()).isTrue();
            assertThat(solution.approaches().get(0).oom()).isFalse();
            assertThat(solution.approaches().get(1).tle()).isFalse();
            assertThat(solution.approaches().get(1).oom()).isTrue();
            assertThat(solution.approaches().get(1).code()).isEqualTo("class B {}");
            assertThat(solution.approaches().get(1).explanation()).isEqualTo("## How it works too");
        }

        @Test
        void leavesBestEmptyWhenTheProblemHasOneSolution() {
            ProblemDetailResponse.Solution solution = detail(meta(null, null), List.of()).solution();

            assertThat(solution.bestTitle()).isNull();
            assertThat(solution.bestWhy()).isNull();
            assertThat(solution.approaches()).isEmpty();
        }
    }

    private static final RoadmapFile.Entry ENTRY = new RoadmapFile.Entry("two-sum", "Two Sum", "easy");

    private static ProblemDetailResponse detail(ProblemMeta meta, List<ApproachContent> approaches) {
        RoadmapFile.Category category = new RoadmapFile.Category("arrays", "Arrays", "", List.of(ENTRY));
        ProblemContent content = new ProblemContent(3, ENTRY, category, meta, new TestsFile(List.of(), List.of()), "",
                "## Intuition", List.of(), "class Best {}", approaches, Path.of("."));
        return ProblemMapper.toDetail(content, "", "", null, null);
    }

    private static ProblemMeta meta(List<ProblemMeta.Approach> approaches, ProblemMeta.Best best) {
        ProblemMeta.Signature signature = new ProblemMeta.Signature("twoSum", List.of(), "int[]");
        return new ProblemMeta("Hash map", new ProblemMeta.Complexity("O(n)", "O(n)"), signature, null, null, null, null,
                null, null, null, null, null, null, null, null, null, approaches, best);
    }
}
