import type { JudgeResult, Progress, TestResult } from '../api/types';
import { ErrorBox, Kbd, Spinner } from '../components/ui';
import { isGood, PROJECT_STATUS_LABEL } from '../lib/format';
import { AcceptedBanner } from './ResultView';
import type { Busy } from './useSession';

interface Group {
  name: string;
  tests: TestResult[];
}

export function ProjectResultView({
  result,
  busy,
  error,
  progress,
  onReveal,
}: {
  result: JudgeResult | null;
  busy: Busy;
  error: string | null;
  progress: Progress | null;
  onReveal: (file: string, line: number) => void;
}) {
  if (busy === 'run' || busy === 'submit') {
    return <Spinner label={busy === 'run' ? 'Running the tests' : 'Running every test, hidden ones too'} />;
  }
  if (error) return <ErrorBox message={error} />;
  if (!result) {
    return (
      <p className="text-sm text-fg-3">
        Run the tests to see results here. <Kbd>⌘/Ctrl '</Kbd> runs the tests you can read, <Kbd>⌘/Ctrl ↵</Kbd> submits with
        the hidden tests too.
      </p>
    );
  }
  const good = isGood(result.status);
  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className={`text-lg font-semibold ${good ? 'text-found' : 'text-bad'}`}>
          {PROJECT_STATUS_LABEL[result.status] ?? result.status}
        </h3>
        {result.total !== null && (
          <span className="font-mono text-xs text-fg-3">
            {result.passed} of {result.total} tests passed{result.runtimeMs !== null ? `, ${result.runtimeMs.toFixed(1)} ms` : ''}
          </span>
        )}
        <span className="text-xs text-fg-3">{result.mode === 'submit' ? 'visible and hidden tests' : 'visible tests'}</span>
      </header>
      {good && result.mode === 'submit' && <AcceptedBanner progress={progress} />}
      {result.compileErrors?.length ? (
        <ul className="flex flex-col gap-1.5">
          {result.compileErrors.map((e, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => e.file && onReveal(e.file, e.line)}
                className="w-full rounded-md border border-bad/50 bg-panel px-3 py-2 text-left font-mono text-xs text-fg hover:border-bad/60"
              >
                <span className="text-bad">
                  {e.file ?? 'Code'}, line {e.line}:
                </span>{' '}
                {e.message}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {!result.tests && result.message && !result.compileErrors?.length && (
        <p className="rounded-md bg-panel-2 p-3 font-mono text-xs text-fg-2">{result.message}</p>
      )}
      {result.tests && groups(result.tests).map((g) => <TestGroup key={g.name} group={g} onReveal={onReveal} />)}
    </div>
  );
}

function groups(tests: TestResult[]): Group[] {
  const byName = new Map<string, TestResult[]>();
  for (const t of tests) {
    const name = t.group || 'Tests';
    byName.set(name, [...(byName.get(name) ?? []), t]);
  }
  return [...byName].map(([name, list]) => ({ name, tests: list }));
}

function TestGroup({ group, onReveal }: { group: Group; onReveal: (file: string, line: number) => void }) {
  const passed = group.tests.filter((t) => isGood(t.status)).length;
  return (
    <section aria-label={group.name} className="flex flex-col gap-1.5">
      <h4 className="flex items-baseline gap-2 text-sm font-semibold text-fg">
        {group.name}
        <span className={`font-mono text-xs font-normal ${passed === group.tests.length ? 'text-found' : 'text-fg-3'}`}>
          {passed} of {group.tests.length}
        </span>
      </h4>
      <ul className="flex flex-col gap-1.5">
        {group.tests.map((t, i) => (
          <TestRow key={i} test={t} onReveal={onReveal} />
        ))}
      </ul>
    </section>
  );
}

function TestRow({ test, onReveal }: { test: TestResult; onReveal: (file: string, line: number) => void }) {
  const good = isGood(test.status);
  const file = test.errorFile;
  const line = test.errorLine;
  return (
    <li className={`rounded-md border px-3 py-2 ${good ? 'border-line' : 'border-bad/40'}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${good ? 'bg-found' : test.status === 'skipped' ? 'bg-fg-3' : 'bg-bad'}`} />
        <span className="text-fg">{test.label}</span>
        {test.hidden && <span className="rounded-sm border border-line px-1 text-fg-3">hidden</span>}
        {!good && <span className="font-medium text-bad">{PROJECT_STATUS_LABEL[test.status] ?? test.status}</span>}
        {good && <span className="sr-only">passed</span>}
        {test.timeMs !== null && test.timeMs !== undefined && (
          <span className="ml-auto font-mono text-fg-3">{test.timeMs.toFixed(1)} ms</span>
        )}
      </div>
      {test.error && (
        <p className="mt-1.5 whitespace-pre-wrap break-words rounded-md bg-panel-2 px-2.5 py-1.5 font-mono text-xs text-bad">
          {test.error}
        </p>
      )}
      {file && line ? (
        <button type="button" onClick={() => onReveal(file, line)} className="mt-1 text-xs text-accent underline">
          Open {file}, line {line}
        </button>
      ) : null}
      {test.stdout && (
        <details className="mt-1.5">
          <summary className="cursor-pointer text-xs text-fg-3">Printed output</summary>
          <pre className="mt-1 max-h-40 overflow-auto rounded-md bg-panel-2 px-2.5 py-1.5 font-mono text-xs text-fg-2">{test.stdout}</pre>
        </details>
      )}
    </li>
  );
}
