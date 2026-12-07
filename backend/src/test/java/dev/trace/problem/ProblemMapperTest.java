package dev.trace.problem;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

import dev.trace.content.ApproachContent;
import dev.trace.content.Language;
import dev.trace.content.ProblemContent;
import dev.trace.content.ProblemMeta;
import dev.trace.content.ProjectContent;
import dev.trace.content.RoadmapFile;
import dev.trace.content.SourceFile;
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
            ProblemMeta.Approach brute = new ProblemMeta.Approach("brute-force", "Brute force", "O(n²)", "O(1)", true, null, "Too slow");
            ProblemSummaryResponse summary = ProblemMapper.toSummary(3, ENTRY, meta(List.of(brute, brute), null), null, JAVA_ONLY, Language.JAVA);

            assertThat(summary.available()).isTrue();
            assertThat(summary.approaches()).isEqualTo(3);
            assertThat(summary.status()).isEqualTo(ProgressRecord.NEW);
            assertThat(summary.kind()).isEqualTo("function");
        }

        @Test
        void treatsAMissingMetaFileAsNotAvailableYet() {
            ProblemSummaryResponse summary = ProblemMapper.toSummary(3, ENTRY, null, null, List.of(), Language.JAVA);

            assertThat(summary.available()).isFalse();
            assertThat(summary.approaches()).isZero();
        }

        @Test
        void tellsProjectsApart() {
            ProblemSummaryResponse summary = ProblemMapper.toSummary(3, ENTRY, projectMeta(), null, JAVA_ONLY, Language.JAVA);

            assertThat(summary.kind()).isEqualTo("project");
            assertThat(summary.available()).isTrue();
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
        void listsEditableFilesBeforeReadOnlyTestsAndKeepsTheReferenceFilesForTheSolution() {
            ProjectContent project = new ProjectContent(
                    List.of(new SourceFile("Pool.java", "class Pool {}")),
                    List.of(new SourceFile("PoolTest.java", "class PoolTest {}")),
                    List.of(new SourceFile("Pool.java", "class Pool { int size; }")));
            ProblemContent content = new ProblemContent(3, ENTRY, CATEGORY, projectMeta(), new TestsFile(List.of(), List.of()),
                    "", "", List.of(), "", List.of(), Path.of("."), project, Language.JAVA, List.of(Language.JAVA));

            ProblemDetailResponse detail = ProblemMapper.toDetail(content, "", null, null);

            assertThat(detail.kind()).isEqualTo("project");
            assertThat(detail.signature()).isNull();
            assertThat(detail.files()).extracting(ProblemDetailResponse.SourceFileView::name, ProblemDetailResponse.SourceFileView::editable)
                    .containsExactly(tuple("Pool.java", true), tuple("PoolTest.java", false));
            assertThat(detail.solution().files()).extracting(ProblemDetailResponse.SourceFileView::content)
                    .containsExactly("class Pool { int size; }");
        }

        @Test
        void leavesBestEmptyWhenTheProblemHasOneSolution() {
            ProblemDetailResponse.Solution solution = detail(meta(null, null), List.of()).solution();

            assertThat(solution.bestTitle()).isNull();
            assertThat(solution.bestWhy()).isNull();
            assertThat(solution.approaches()).isEmpty();
        }
    }

    private static final List<Language> JAVA_ONLY = List.of(Language.JAVA);
    private static final RoadmapFile.Entry ENTRY = new RoadmapFile.Entry("two-sum", "Two Sum", "easy");
    private static final RoadmapFile.Category CATEGORY = new RoadmapFile.Category("arrays", "Arrays", "", List.of(ENTRY));

    private static ProblemDetailResponse detail(ProblemMeta meta, List<ApproachContent> approaches) {
        ProblemContent content = new ProblemContent(3, ENTRY, CATEGORY, meta, new TestsFile(List.of(), List.of()), "",
                "## Intuition", List.of(), "class Best {}", approaches, Path.of("."), null, Language.JAVA, List.of(Language.JAVA));
        return ProblemMapper.toDetail(content, "", null, null);
    }

    private static ProblemMeta meta(List<ProblemMeta.Approach> approaches, ProblemMeta.Best best) {
        ProblemMeta.Signature signature = new ProblemMeta.Signature("twoSum", List.of(), "int[]");
        return new ProblemMeta("Hash map", new ProblemMeta.Complexity("O(n)", "O(n)"), signature, null, null, null, null,
                null, null, null, null, null, null, null, null, null, approaches, best, null);
    }

    private static ProblemMeta projectMeta() {
        return new ProblemMeta(null, null, null, "project", null, null, null, 5000L, null, null, null, null, null, null,
                null, null, null, null, List.of("Pool.java"));
    }
}
