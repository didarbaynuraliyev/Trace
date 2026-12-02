import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Json, ProblemDetail } from '../api/types';
import { PrepBar } from '../components/PrepBar';
import { SplitPane } from '../components/SplitPane';
import { TabPanel, Tabs } from '../components/Tabs';
import { Button, buttonClass, ErrorBox, Kbd } from '../components/ui';
import { CodeEditor, toMarkers, type EditorMarker } from '../editor/CodeEditor';
import { DescriptionTab } from '../problem/DescriptionTab';
import { HintsTab } from '../problem/HintsTab';
import { parseDraft, type DraftInput } from '../problem/InputFields';
import { MyTraceView } from '../problem/MyTraceView';
import { NotesTab } from '../problem/NotesTab';
import { ProblemHeader } from '../problem/ProblemHeader';
import { ProjectEditor, type FileReveal } from '../problem/ProjectEditor';
import { ProjectResultView } from '../problem/ProjectResultView';
import { ResultView } from '../problem/ResultView';
import { SolutionTab } from '../problem/SolutionTab';
import { SubmissionsTab } from '../problem/SubmissionsTab';
import { TestcasesView } from '../problem/TestcasesView';
import { TraceModal } from '../problem/TraceModal';
import { useSession, type Session } from '../problem/useSession';

type LeftTab = 'description' | 'hints' | 'solution' | 'notes' | 'submissions';
type ConsoleTab = 'testcases' | 'result' | 'visualize';

export default function ProblemPage() {
  return (
    <div className="flex h-full flex-col text-sm">
      <PrepBar />
      <ProblemBody />
    </div>
  );
}

function ProblemBody() {
  const { slug = '' } = useParams();
  const session = useSession(slug);
  const problem = session.problem.data;

  if (session.problem.error) {
    return (
      <main className="mx-auto grid w-full max-w-[37rem] content-start justify-items-start gap-4 px-6 py-14">
        <ErrorBox message={session.problem.error} onRetry={session.problem.reload} />
        <Link to="/" className={buttonClass()}>
          Back to Practice
        </Link>
      </main>
    );
  }
  if (!problem || !session.progress.data || session.code === null) {
    return (
      <p role="status" className="px-6 py-9 text-sm text-fg-3 max-md:px-4">
        Loading the problem…
      </p>
    );
  }
  return <Workspace key={slug} session={session} problem={problem} />;
}

const LEFT_TABS: LeftTab[] = ['description', 'hints', 'solution', 'notes', 'submissions'];

function Workspace({ session, problem }: { session: Session; problem: ProblemDetail }) {
  const progress = session.progress.data!;
  useEffect(() => {
    document.title = `${problem.title} | Hone`;
  }, [problem.title]);
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab') as LeftTab | null;
  const leftTab: LeftTab = requested && LEFT_TABS.includes(requested) ? requested : 'description';
  const setLeftTab = (tab: LeftTab) => setParams(tab === 'description' ? {} : { tab }, { replace: true });
  const isProject = problem.kind === 'project';
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>(isProject ? 'result' : 'testcases');
  const [fileReveal, setFileReveal] = useState<FileReveal | null>(null);
  const [cases, setCases] = useState<DraftInput[]>([]);
  const [caseError, setCaseError] = useState<string | null>(null);
  const [reveal, setReveal] = useState<{ line: number; nonce: number } | null>(null);
  const [traceOpen, setTraceOpen] = useState(false);

  useEffect(() => {
    if (session.trace?.result.steps?.length) setTraceOpen(true);
  }, [session.trace]);

  const revealLine = useCallback((line: number) => setReveal({ line, nonce: Date.now() }), []);
  const revealFile = useCallback((file: string, line: number) => setFileReveal({ file, line, nonce: Date.now() }), []);

  const run = useCallback(() => {
    if (isProject) {
      setConsoleTab('result');
      void session.run([]);
      return;
    }
    const inputs: Record<string, Json>[] = [];
    for (const [i, draft] of cases.entries()) {
      const parsed = parseDraft(draft, problem.signature?.params ?? []);
      if (!parsed.value) {
        setCaseError(`Custom ${i + 1}: ${parsed.error}`);
        setConsoleTab('testcases');
        return;
      }
      inputs.push(parsed.value);
    }
    setCaseError(null);
    setConsoleTab('result');
    void session.run(inputs);
  }, [cases, problem.signature, session, isProject]);

  const submit = useCallback(() => {
    setConsoleTab('result');
    void session.submit();
  }, [session]);

  const markers = useMemo<EditorMarker[]>(() => {
    const result = session.result;
    if (!result) return [];
    const failing = result.tests?.find((t) => t.errorLine);
    const runtime = failing?.errorLine ? [{ line: failing.errorLine, message: failing.error ?? 'Runtime error' }] : [];
    return [...toMarkers(result.compileErrors), ...runtime];
  }, [session.result]);

  const reset = () => {
    const what = isProject ? 'your files with the starter files' : 'your code with the starter code';
    if (window.confirm(`Replace ${what}? Your previous submissions stay in the Submissions tab.`)) {
      session.resetCode();
    }
  };

  const left = (
    <LeftPane
      problem={problem}
      session={session}
      tab={leftTab}
      onTab={setLeftTab}
      onLoadCode={(code) => session.setCode(code)}
      isProject={isProject}
    />
  );

  const editor = (
    <section aria-label="Editor" className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel lg:min-h-0">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3">
        <span className="font-mono text-xs text-fg-2">{isProject ? 'Java 21, JUnit 5' : 'Java 21'}</span>
        <span aria-live="polite" className="text-xs text-fg-3">
          {{ idle: '', saving: 'Saving…', saved: 'Saved', error: 'Not saved', 'signed-out': 'Sign in to save' }[session.saveState]}
        </span>
        <div className="flex-1" />
        <Button variant="ghost" icon="reset" onClick={reset}>
          Reset
        </Button>
        <Button
          icon="play"
          onClick={run}
          disabled={session.busy !== null}
          title={isProject ? "Run the tests you can read (⌘/Ctrl + ')" : "Run examples (⌘/Ctrl + ')"}
        >
          Run
        </Button>
        <Button
          variant="success"
          icon="check"
          onClick={submit}
          disabled={session.busy !== null}
          title={isProject ? 'Submit with the hidden tests too (⌘/Ctrl + Enter)' : 'Submit (⌘/Ctrl + Enter)'}
        >
          Submit
        </Button>
      </div>
      <div className="min-h-0 flex-1">
        {isProject ? (
          <ProjectEditor
            problem={problem}
            code={session.code ?? ''}
            onChange={session.setCode}
            result={session.result}
            onRun={run}
            onSubmit={submit}
            reveal={fileReveal}
          />
        ) : (
          <CodeEditor value={session.code ?? ''} onChange={session.setCode} markers={markers} onRun={run} onSubmit={submit} revealLine={reveal} />
        )}
      </div>
    </section>
  );

  const consolePanel = (
    <section aria-label="Console" className="flex min-h-[300px] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel lg:min-h-0">
      <div className="flex shrink-0 items-center border-b border-line px-2">
        <Tabs<ConsoleTab>
          idPrefix="console"
          label="Console"
          active={consoleTab}
          onChange={setConsoleTab}
          tabs={
            isProject
              ? [{ id: 'result', label: 'Tests', icon: 'check' }]
              : [
                  { id: 'testcases', label: 'Testcases', icon: 'code' },
                  { id: 'result', label: 'Result', icon: 'check' },
                  { id: 'visualize', label: 'Visualize my code', icon: 'spark' },
                ]
          }
        />
        <div className="ml-auto hidden pr-2 text-xs text-fg-3 xl:block">
          <Kbd>⌘ '</Kbd> runs, <Kbd>⌘ ↵</Kbd> submits
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {!isProject && (
          <TabPanel id="testcases" idPrefix="console" active={consoleTab === 'testcases'}>
            <TestcasesView problem={problem} cases={cases} onChange={setCases} error={caseError} />
          </TabPanel>
        )}
        <TabPanel id="result" idPrefix="console" active={consoleTab === 'result'}>
          {isProject ? (
            <ProjectResultView
              result={session.result}
              busy={session.busy}
              error={session.busy === null && consoleTab === 'result' ? session.actionError : null}
              progress={progress}
              onReveal={revealFile}
            />
          ) : (
            <ResultView
              result={session.result}
              busy={session.busy}
              error={session.busy === null && consoleTab === 'result' ? session.actionError : null}
              progress={progress}
              onRevealLine={revealLine}
            />
          )}
        </TabPanel>
        {!isProject && <TabPanel id="visualize" idPrefix="console" active={consoleTab === 'visualize'}>
          <MyTraceView
            problem={problem}
            cases={cases}
            busy={session.busy}
            error={session.actionError}
            trace={session.trace}
            onTrace={(input, label) => void session.traceMine(input, label)}
            onOpen={() => setTraceOpen(true)}
          />
        </TabPanel>}
      </div>
    </section>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ProblemHeader problem={problem} progress={progress} timer={session.timer} />
      <main className="flex min-h-0 flex-1 flex-col overflow-auto p-2 lg:overflow-hidden">
        <SplitPane
          direction="horizontal"
          storageKey="trace.split.main"
          initial={44}
          min={28}
          max={70}
          label="Resize the description and editor panes"
          first={left}
          second={
            <SplitPane
              direction="vertical"
              storageKey="trace.split.editor"
              initial={60}
              min={25}
              max={85}
              label="Resize the editor and console"
              first={editor}
              second={consolePanel}
            />
          }
        />
      </main>
      {traceOpen && session.trace && <TraceModal trace={session.trace} onClose={() => setTraceOpen(false)} />}
    </div>
  );
}

function LeftPane({
  problem,
  session,
  tab,
  onTab,
  onLoadCode,
  isProject,
}: {
  problem: ProblemDetail;
  session: Session;
  tab: LeftTab;
  onTab: (tab: LeftTab) => void;
  onLoadCode: (code: string) => void;
  isProject: boolean;
}) {
  const progress = session.progress.data!;
  const revealHints = (count: number) => void session.save({ hintsRevealed: count }).catch(() => undefined);
  const viewSolution = () => void session.save({ solutionViewed: true }).catch(() => undefined);
  const hintBadge = (
    <span className="rounded-sm border border-line px-1 text-xs tabular-nums text-fg-3">
      {progress.hintsRevealed} of {problem.hints.length}
    </span>
  );

  return (
    <section aria-label="Problem" className="flex min-h-[480px] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel lg:mr-1 lg:min-h-0">
      <div className="shrink-0 border-b border-line px-2">
        <Tabs<LeftTab>
          idPrefix="left"
          label="Problem sections"
          active={tab}
          onChange={onTab}
          tabs={[
            { id: 'description', label: 'Description', icon: 'book' },
            { id: 'hints', label: 'Hints', icon: 'bulb', badge: hintBadge },
            { id: 'solution', label: 'Solution', icon: 'eye' },
            { id: 'notes', label: 'Notes', icon: 'notes' },
            { id: 'submissions', label: 'Submissions', icon: 'history' },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-5 [mask-image:linear-gradient(to_bottom,black_calc(100%-1.25rem),transparent)]">
        <TabPanel id="description" idPrefix="left" active={tab === 'description'}>
          <DescriptionTab problem={problem} progress={progress} />
        </TabPanel>
        <TabPanel id="hints" idPrefix="left" active={tab === 'hints'}>
          <HintsTab problem={problem} revealed={progress.hintsRevealed} onReveal={revealHints} />
        </TabPanel>
        <TabPanel id="solution" idPrefix="left" active={tab === 'solution'}>
          <SolutionTab problem={problem} viewed={progress.solutionViewed} onView={viewSolution} />
        </TabPanel>
        <TabPanel id="notes" idPrefix="left" active={tab === 'notes'} className="h-full">
          <NotesTab progress={progress} save={session.save} />
        </TabPanel>
        <TabPanel id="submissions" idPrefix="left" active={tab === 'submissions'}>
          <SubmissionsTab slug={problem.slug} version={session.attemptsVersion} onLoad={onLoadCode} isProject={isProject} />
        </TabPanel>
      </div>
    </section>
  );
}
