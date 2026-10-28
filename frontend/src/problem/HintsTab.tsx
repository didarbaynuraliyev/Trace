import type { ProblemDetail } from '../api/types';
import { Icon } from '../components/Icon';
import { Markdown } from '../components/Markdown';
import { Button } from '../components/ui';
import { ReferencePlayer } from './ReferencePlayer';

export function HintsTab({
  problem,
  revealed,
  onReveal,
}: {
  problem: ProblemDetail;
  revealed: number;
  onReveal: (count: number) => void;
}) {
  if (problem.hints.length === 0) return <p className="text-sm text-fg-3">No hints for this problem yet.</p>;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] text-fg-2">
        Open hints one at a time, from a gentle nudge to the full approach. Solving without opening any of them counts as a
        clean solve.
      </p>
      {problem.hints.map((hint, index) => {
        const open = index < revealed;
        return (
          <section
            key={index}
            aria-label={`Hint ${index + 1}`}
            className={`rounded-xl border p-4 transition ${open ? 'border-line bg-panel' : 'border-dashed border-line-strong'}`}
          >
            <header className="flex items-center gap-2">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-raised font-mono text-xs text-fg-2">
                {index + 1}
              </span>
              <h3 className="flex-1 text-sm font-semibold">
                {open ? hint.title : hint.visual ? 'Visual hint' : index === problem.hints.length - 1 ? 'The approach' : 'Hint'}
              </h3>
              {hint.visual && <Icon name="eye" className="text-fg-3" />}
            </header>
            {open ? (
              <div className="mt-3 flex flex-col gap-3">
                <Markdown>{hint.body}</Markdown>
                {hint.visual && problem.examples[hint.visual.example] && (
                  <>
                    <ReferencePlayer
                      slug={problem.slug}
                      input={problem.examples[hint.visual.example].input}
                      until={hint.visual.until}
                      autoPlay
                      title="Visual hint"
                    />
                    {hint.visual.caption && <p className="text-[13px] font-medium text-fg">{hint.visual.caption}</p>}
                  </>
                )}
              </div>
            ) : (
              <Button className="mt-3" icon="bulb" onClick={() => onReveal(index + 1)}>
                Reveal hint {index + 1}
              </Button>
            )}
          </section>
        );
      })}
    </div>
  );
}
