import type { ProblemDetail } from '../api/types';
import { Button, IconButton } from '../components/ui';
import { draftFrom, InputFields, InputView, type DraftInput, NO_PARAMS } from './InputFields';

export const MAX_CUSTOM_CASES = 5;

export function TestcasesView({
  problem,
  cases,
  onChange,
  error,
}: {
  problem: ProblemDetail;
  cases: DraftInput[];
  onChange: (cases: DraftInput[]) => void;
  error: string | null;
}) {
  const add = () => onChange([...cases, draftFrom(problem.examples[0]?.input ?? {})]);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-fg-2">
        Run checks every example plus your own cases. Expected answers for your cases come from the reference solution.
      </p>
      {problem.examples.map((example, i) => (
        <section key={i} aria-label={`Example ${i + 1}`} className="rounded-xl border border-line p-3">
          <h4 className="mb-2 text-xs font-semibold text-fg-2">Example {i + 1}</h4>
          <InputView input={example.input} />
        </section>
      ))}
      {cases.map((draft, i) => (
        <section key={i} aria-label={`Custom case ${i + 1}`} className="rounded-xl border border-accent/40 p-3">
          <header className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-semibold text-fg-2">Custom {i + 1}</h4>
            <IconButton icon="trash" label={`Remove custom case ${i + 1}`} onClick={() => onChange(cases.filter((_, j) => j !== i))} />
          </header>
          <InputFields
            params={(problem.signature?.params ?? NO_PARAMS)}
            draft={draft}
            onChange={(next) => onChange(cases.map((c, j) => (j === i ? next : c)))}
            idPrefix={`case-${i}`}
          />
        </section>
      ))}
      {error && (
        <p role="alert" className="text-sm text-bad">
          {error}
        </p>
      )}
      <Button icon="plus" onClick={add} disabled={cases.length >= MAX_CUSTOM_CASES} className="self-start">
        Add a test case
      </Button>
    </div>
  );
}
