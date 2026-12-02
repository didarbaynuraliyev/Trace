import { useState } from 'react';
import type { Json, ProblemDetail } from '../api/types';
import { Button, Choice, CHOICE_GROUP, ErrorBox, Spinner } from '../components/ui';
import { formatJson } from '../lib/format';
import { parseDraft, type DraftInput, NO_PARAMS } from './InputFields';
import type { Busy, TraceRun } from './useSession';

export function MyTraceView({
  problem,
  cases,
  busy,
  error,
  trace,
  onTrace,
  onOpen,
}: {
  problem: ProblemDetail;
  cases: DraftInput[];
  busy: Busy;
  error: string | null;
  trace: TraceRun | null;
  onTrace: (input: Record<string, Json>, label: string) => void;
  onOpen: () => void;
}) {
  const [choice, setChoice] = useState(0);
  const options = [
    ...problem.examples.map((e, i) => ({ label: `Example ${i + 1}`, parsed: { value: e.input, error: null as string | null } })),
    ...cases.map((c, i) => ({ label: `Custom ${i + 1}`, parsed: parseDraft(c, (problem.signature?.params ?? NO_PARAMS)) })),
  ];
  const selected = options[Math.min(choice, options.length - 1)];

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-fg-2">
        Runs <strong className="text-fg">your</strong> code under a Java debugger and animates every line it executes:
        variables, arrays, maps and the call stack. Small inputs work best.
      </p>
      <div role="radiogroup" aria-label="Input to trace" className={CHOICE_GROUP}>
        {options.map((o, i) => (
          <Choice key={o.label} active={i === choice} onClick={() => setChoice(i)}>
            {o.label}
          </Choice>
        ))}
      </div>
      {selected?.parsed.error && <p className="text-xs text-bad">{selected.parsed.error}</p>}
      <Button
        variant="primary"
        icon="spark"
        className="self-start"
        disabled={busy !== null || !selected?.parsed.value}
        onClick={() => selected?.parsed.value && onTrace(selected.parsed.value, selected.label)}
      >
        Visualize my code
      </Button>
      {busy === 'trace' && <Spinner label="Stepping through your code" />}
      {error && busy === null && <ErrorBox message={error} />}
      {trace && busy === null && <TraceSummary trace={trace} onOpen={onOpen} />}
    </div>
  );
}

function TraceSummary({ trace, onOpen }: { trace: TraceRun; onOpen: () => void }) {
  const r = trace.result;
  if (r.status === 'compile_error') {
    return <ErrorBox message={`Compile error on line ${r.compileErrors?.[0]?.line}: ${r.compileErrors?.[0]?.message}`} />;
  }
  if (r.status === 'invalid_input' || r.status === 'internal_error') return <ErrorBox message={r.error ?? r.message ?? 'Tracing failed'} />;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-3">
      <p className="text-sm text-fg">
        {trace.label}: {r.steps?.length ?? 0} steps
        {r.status === 'truncated' && <span className="text-medium"> ({r.message})</span>}
      </p>
      {r.error ? (
        <p className="font-mono text-xs text-bad">{r.error}</p>
      ) : (
        r.status === 'ok' && <p className="font-mono text-xs text-fg-2">returned {formatJson(r.result)}</p>
      )}
      <Button icon="play" onClick={onOpen} className="self-start" disabled={!r.steps?.length}>
        Open visualization
      </Button>
    </div>
  );
}
