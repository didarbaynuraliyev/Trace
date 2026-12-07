package dev.trace.problem;

import dev.trace.content.ApproachContent;
import dev.trace.content.Hint;
import dev.trace.content.Language;
import dev.trace.content.ProblemContent;
import dev.trace.content.ProblemMeta;
import dev.trace.content.RoadmapFile;
import dev.trace.content.SourceFile;
import dev.trace.content.TestsFile;
import dev.trace.problem.dto.CategoryResponse;
import dev.trace.problem.dto.ProblemDetailResponse;
import dev.trace.problem.dto.ProblemDetailResponse.Neighbor;
import dev.trace.problem.dto.ProblemSummaryResponse;
import dev.trace.progress.ProgressRecord;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

public final class ProblemMapper {
    private static final ProblemMeta.Signature DESIGN_SIGNATURE = new ProblemMeta.Signature(
            "operations",
            List.of(new ProblemMeta.Param("ops", "String[]"), new ProblemMeta.Param("args", "List<List<Object>>")),
            "List<Object>");

    private ProblemMapper() {
    }

    public static ProblemSummaryResponse toSummary(int number, RoadmapFile.Entry entry, ProblemMeta meta, ProgressRecord progress,
                                                   List<Language> languages, Language requested) {
        String status = progress == null ? ProgressRecord.NEW : progress.status();
        boolean clean = progress != null && progress.solvedClean();
        String updatedAt = progress == null ? null : progress.updatedAt();
        String solvedAt = progress == null ? null : progress.firstSolvedAt();
        int approaches = meta == null ? 0 : meta.approachCount();
        return new ProblemSummaryResponse(number, entry.slug(), entry.title(), entry.difficulty(), approaches > 0, approaches,
                status, clean, updatedAt, solvedAt, kind(meta), Language.ids(languages), languages.contains(requested));
    }

    private static String kind(ProblemMeta meta) {
        return meta == null ? ProblemMeta.FUNCTION : Objects.requireNonNullElse(meta.kind(), ProblemMeta.FUNCTION);
    }

    public static CategoryResponse toCategory(RoadmapFile.Category category, List<ProblemSummaryResponse> problems) {
        return new CategoryResponse(category.id(), category.title(), category.summary(), problems);
    }

    public static ProblemDetailResponse toDetail(ProblemContent p, String starterCode,
                                                 Neighbor previous, Neighbor next) {
        ProblemMeta meta = p.meta();
        return new ProblemDetailResponse(
                p.number(), p.entry().slug(), p.entry().title(), p.entry().difficulty(),
                p.category().id(), p.category().title(), p.statement(),
                examples(p.tests()), meta.pattern(), complexity(meta.complexity()), signature(meta, p.language()),
                starterCode, p.hints().stream().map(ProblemMapper::hint).toList(),
                solution(p), previous, next,
                kind(meta), files(p), p.language().id(), Language.ids(p.languages()));
    }

    private static List<ProblemDetailResponse.SourceFileView> files(ProblemContent p) {
        if (!p.isProject()) return List.of();
        return Stream.concat(
                p.project().starter().stream().map(f -> view(f, true)),
                p.project().tests().stream().map(f -> view(f, false))).toList();
    }

    private static ProblemDetailResponse.SourceFileView view(SourceFile file, boolean editable) {
        return new ProblemDetailResponse.SourceFileView(file.name(), file.content(), editable);
    }

    private static ProblemDetailResponse.Solution solution(ProblemContent p) {
        ProblemMeta.Best best = p.meta().best();
        List<ProblemDetailResponse.Approach> approaches = p.approaches().stream().map(ProblemMapper::approach).toList();
        List<ProblemDetailResponse.SourceFileView> files = p.isProject()
                ? p.project().solution().stream().map(f -> view(f, false)).toList()
                : List.of();
        return new ProblemDetailResponse.Solution(p.solution(), p.referenceCode(),
                best == null ? null : best.title(), best == null ? null : best.why(), approaches, files);
    }

    private static ProblemDetailResponse.Approach approach(ApproachContent a) {
        ProblemMeta.Approach m = a.meta();
        return new ProblemDetailResponse.Approach(m.id(), m.title(), m.time(), m.space(), Boolean.TRUE.equals(m.tle()),
                Boolean.TRUE.equals(m.oom()), m.verdict(), a.explanation(), a.code());
    }

    public static Neighbor toNeighbor(RoadmapFile.Entry entry) {
        return entry == null ? null : new Neighbor(entry.slug(), entry.title());
    }

    private static List<ProblemDetailResponse.Example> examples(TestsFile tests) {
        return Objects.requireNonNullElse(tests.examples(), List.<TestsFile.TestCase>of()).stream()
                .map(t -> new ProblemDetailResponse.Example(t.input(), t.expected(), t.explanation()))
                .toList();
    }

    private static ProblemDetailResponse.Complexity complexity(ProblemMeta.Complexity c) {
        return c == null ? null : new ProblemDetailResponse.Complexity(c.time(), c.space());
    }

    private static ProblemDetailResponse.Signature signature(ProblemMeta meta, Language language) {
        if (meta.isDesign()) return signature(DESIGN_SIGNATURE, List.of(), language);
        if (meta.signature() == null) return null;
        return signature(meta.signature(), Objects.requireNonNullElse(meta.extraInputs(), List.of()), language);
    }

    private static ProblemDetailResponse.Signature signature(ProblemMeta.Signature s, List<ProblemMeta.Param> extra, Language language) {
        List<ProblemDetailResponse.Param> params = Stream.concat(s.params().stream(), extra.stream())
                .map(p -> new ProblemDetailResponse.Param(p.name(), LanguageSyntax.type(p.type(), language)))
                .toList();
        String returns = s.returns() == null ? null : LanguageSyntax.type(s.returns(), language);
        return new ProblemDetailResponse.Signature(LanguageSyntax.methodName(s.method(), language), params, returns);
    }

    private static ProblemDetailResponse.HintView hint(Hint h) {
        ProblemDetailResponse.VisualHint visual = h.visual() == null ? null : new ProblemDetailResponse.VisualHint(
                Objects.requireNonNullElse(h.visual().example(), 0), h.visual().until(), h.visual().caption());
        return new ProblemDetailResponse.HintView(h.title(), h.body(), visual);
    }
}
