import { useEffect, useState } from 'react';
import type { JudgeResult, Progress, TestResult } from '../api/types';
import { Icon } from '../components/Icon';
import { ErrorBox, Kbd, Spinner } from '../components/ui';
import { formatJson, isGood, STATUS_LABEL } from '../lib/format';
import { InputView } from './InputFields';
import type { Busy } from './useSession';

export function ResultView({
  result,
  busy,
  error,
  progress,
  onRevealLine,
}: {
  result: JudgeResult | null;
  busy: Busy;
  error: string | null;
  progress: Progress | null;
  onRevealLine: (line: number) => void;
}) {
  if (busy === 'run' || busy === 'submit') {
    return <Spinner label={busy === 'run' ? 'Running the examples' : 'Judging against every test'} />;
  }
  if (error) return <ErrorBox message={error} />;
  if (!result) {
    return (
      <p className="text-sm text-fg-3">
        Run your code to see results here. <Kbd>⌘/Ctrl '</Kbd> runs the examples, <Kbd>⌘/Ctrl ↵</Kbd> submits.
      </p>
    );
  }
  const good = isGood(result.status);
  return (
    <div className="flex flex-col gap-3">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className={`text-lg font-semibold ${good ? 'text-found' : 'text-bad'}`}>{STATUS_LABEL[result.status] ?? result.status}</h3>
        {result.total !== null && (
          <span className="font-mono text-xs text-fg-3">
            {result.passed}/{result.total} tests passed{result.runtimeMs !== null ? ` · ${result.runtimeMs.toFixed(1)} ms` : ''}
          </span>
        )}
        <span className="text-xs text-fg-3">{result.mode === 'submit' ? 'all tests' : 'examples and custom tests'}</span>
      </header>
      {good && result.mode === 'submit' && <AcceptedBanner progress={progress} />}
      {result.status === 'time_limit' && (
        <p className="text-[13px] text-fg-2">
          Your code was too slow on a large input. Look for a nested loop or repeated work you can replace with a hash map,
          two pointers, or a precomputed table.
        </p>
      )}
      {result.compileErrors?.length ? (
        <ul className="flex flex-col gap-1.5">
          {result.compileErrors.map((e, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => onRevealLine(e.line)}
                className="w-full rounded-md border border-bad/30 bg-bad/10 px-3 py-2 text-left font-mono text-[12.5px] text-fg hover:border-bad/60"
              >
                <span className="text-bad">Line {e.line}:</span> {e.message}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {!result.tests && result.message && !result.compileErrors?.length && (
        <p className="rounded-md bg-panel-2 p-3 font-mono text-[12.5px] text-fg-2">{result.message}</p>
      )}
      {result.tests && <TestList tests={result.tests} onRevealLine={onRevealLine} />}
    </div>
  );
}

function AcceptedBanner({ progress }: { progress: Progress | null }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-found/40 bg-found/10 px-4 py-3">
      <Icon name="check" size={20} className="text-found" />
      <p className="text-sm text-fg">
        {progress?.solvedClean ? 'Solved without hints. Nice work.' : 'Solved. Try it again later without help to make it stick.'}
      </p>
    </div>
  );
}

function TestList({ tests, onRevealLine }: { tests: TestResult[]; onRevealLine: (line: number) => void }) {
  const firstFailure = Math.max(0, tests.findIndex((t) => !isGood(t.status)));
  const [selected, setSelected] = useState(firstFailure);
  useEffect(() => setSelected(firstFailure), [tests, firstFailure]);
  const test = tests[Math.min(selected, tests.length - 1)];

  return (
    <>
      <div role="tablist" aria-label="Test cases" className="flex flex-wrap gap-1.5">
        {tests.map((t, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === selected}
            onClick={() => setSelected(i)}
            className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs transition ${
              i === selected ? 'border-line-strong bg-raised text-fg' : 'border-line text-fg-2 hover:border-line-strong'
            }`}
          >
            <span className={`size-1.5 rounded-full ${isGood(t.status) ? 'bg-found' : 'bg-bad'}`} />
            {t.label}
          </button>
        ))}
      </div>
      {test && <TestDetail test={test} onRevealLine={onRevealLine} />}
    </>
  );
}

function TestDetail({ test, onRevealLine }: { test: TestResult; onRevealLine: (line: number) => void }) {
  const showActual = (test.actual !== undefined && test.actual !== null) || test.status === 'wrong_answer';
  const showExpected = test.expected !== undefined;
  return (
    <div className="flex flex-col gap-2.5">
      {test.status !== 'passed' && (
        <p className={`text-sm font-medium ${isGood(test.status) ? 'text-found' : 'text-bad'}`}>
          {STATUS_LABEL[test.status] ?? test.status}
          {test.timeMs !== null && <span className="ml-2 font-mono text-xs text-fg-3">{test.timeMs.toFixed(1)} ms</span>}
        </p>
      )}
      <div className={`grid gap-2.5 ${showActual && showExpected ? 'sm:grid-cols-2' : ''}`}>
        {showActual && (
          <Field label="Your output">
            <Mono tone={test.status === 'wrong_answer' ? 'bad' : 'normal'}>{formatJson(test.actual, 3000)}</Mono>
          </Field>
        )}
        {showExpected && (
          <Field label="Expected">
            <Mono>{formatJson(test.expected, 3000)}</Mono>
          </Field>
        )}
      </div>
      {test.error && (
        <Field label="Error">
          <Mono tone="bad">{test.error}</Mono>
          {test.errorLine && (
            <button type="button" onClick={() => onRevealLine(test.errorLine!)} className="mt-1 text-xs text-accent underline">
              Go to line {test.errorLine}
            </button>
          )}
        </Field>
      )}
      <Field label="Input">
        <InputView input={test.input} />
      </Field>
      {test.stdout && (
        <Field label="Stdout">
          <pre className="max-h-40 overflow-auto rounded-md bg-panel-2 px-2.5 py-1.5 font-mono text-[12px] text-fg-2">{test.stdout}</pre>
        </Field>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-medium text-fg-3">{label}</p>
      {children}
    </div>
  );
}

function Mono({ children, tone = 'normal' }: { children: string; tone?: 'normal' | 'bad' }) {
  return (
    <p className={`break-all rounded-md bg-panel-2 px-2.5 py-1.5 font-mono text-[12.5px] ${tone === 'bad' ? 'text-bad' : 'text-fg'}`}>
      {children}
    </p>
  );
}
