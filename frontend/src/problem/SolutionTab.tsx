import { useMemo, useState } from 'react';
import type { Json, ProblemDetail } from '../api/types';
import { Markdown } from '../components/Markdown';
import { Button, Choice } from '../components/ui';
import { draftFrom, InputFields, parseDraft, type DraftInput } from './InputFields';
import { ReferencePlayer } from './ReferencePlayer';

export function SolutionTab({
  problem,
  viewed,
  onView,
}: {
  problem: ProblemDetail;
  viewed: boolean;
  onView: () => void;
}) {
  if (!viewed) {
    return (
      <div className="rounded-xl border border-dashed border-line-strong p-6 text-center">
        <h3 className="font-semibold">Full solution</h3>
        <p className="mx-auto mt-2 max-w-sm text-[13px] text-fg-2">
          An animated walkthrough of the optimal approach, the Java code, and the reasoning behind it. Once you open it, a
          later Accepted no longer counts as a clean solve.
        </p>
        <Button variant="primary" className="mt-4" icon="eye" onClick={onView}>
          Show the solution
        </Button>
      </div>
    );
  }
  return <SolutionContent problem={problem} />;
}

function SolutionContent({ problem }: { problem: ProblemDetail }) {
  const [choice, setChoice] = useState<number | 'custom'>(0);
  const [draft, setDraft] = useState<DraftInput>(() => draftFrom(problem.examples[0]?.input ?? {}));
  const custom = useMemo(() => parseDraft(draft, problem.signature.params), [draft, problem.signature.params]);
  const input: Record<string, Json> | null = choice === 'custom' ? custom.value : (problem.examples[choice]?.input ?? null);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {problem.pattern && (
          <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">{problem.pattern}</span>
        )}
        {problem.complexity && (
          <>
            <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-fg-2">
              time {problem.complexity.time}
            </span>
            <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-fg-2">
              space {problem.complexity.space}
            </span>
          </>
        )}
      </div>

      <section aria-label="Animated walkthrough" className="flex flex-col gap-3">
        <div role="radiogroup" aria-label="Input for the animation" className="flex flex-wrap gap-1.5">
          {problem.examples.map((_, index) => (
            <Choice key={index} active={choice === index} onClick={() => setChoice(index)}>
              Example {index + 1}
            </Choice>
          ))}
          <Choice active={choice === 'custom'} onClick={() => setChoice('custom')}>
            Your input
          </Choice>
        </div>
        {choice === 'custom' && (
          <div className="rounded-xl border border-line bg-panel p-3">
            <InputFields params={problem.signature.params} draft={draft} onChange={setDraft} idPrefix="solution-input" />
            {custom.error && <p className="mt-2 text-xs text-bad">{custom.error}</p>}
          </div>
        )}
        {input && <ReferencePlayer slug={problem.slug} input={input} code={problem.solution.code} title="Solution walkthrough" />}
      </section>

      <Markdown>{problem.solution.explanation}</Markdown>
    </div>
  );
}

