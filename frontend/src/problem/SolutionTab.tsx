import { useMemo, useState } from 'react';
import type { Approach, Json, ProblemDetail } from '../api/types';
import { Icon } from '../components/Icon';
import { CodeView } from '../components/CodeView';
import { Markdown } from '../components/Markdown';
import { Button, Choice, CHOICE_GROUP } from '../components/ui';
import { DEFAULT_LANGUAGE, languageName, type LanguageId } from '../lib/languages';
import { draftFrom, InputFields, parseDraft, type DraftInput, NO_PARAMS } from './InputFields';
import { ReferencePlayer } from './ReferencePlayer';

const BEST = 'best';

interface Row {
  id: string;
  title: string;
  time: string;
  space: string;
  tle: boolean;
  oom: boolean;
  best: boolean;
}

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
    const name = languageName(problem.language);
    return (
      <div className="rounded-xl border border-dashed border-line-strong p-6 text-center">
        <h3 className="font-semibold">Full solution</h3>
        <p className="mx-auto mt-2 max-w-sm text-xs text-fg-2">
          {problem.kind === 'project'
            ? 'A reference version of every file you edit, and the reasoning behind each change.'
            : problem.solution.approaches.length > 0
              ? `${problem.solution.approaches.length + 1} approaches ranked from simplest to best, each with an animated walkthrough, its ${name} code and the reasoning.`
              : `An animated walkthrough of the optimal approach, the ${name} code, and the reasoning behind it.`}{' '}
          Once you open it, a later Accepted no longer counts as a clean solve.
        </p>
        <Button variant="primary" className="mt-4" icon="eye" onClick={onView}>
          Show the solution
        </Button>
      </div>
    );
  }
  if (problem.kind === 'project') return <ProjectSolution problem={problem} />;
  return problem.solution.approaches.length > 0 ? <Approaches problem={problem} /> : <SingleSolution problem={problem} />;
}

function ProjectSolution({ problem }: { problem: ProblemDetail }) {
  const files = problem.solution.files;
  const [selected, setSelected] = useState(files[0]?.name ?? '');
  const file = files.find((f) => f.name === selected) ?? files[0];
  return (
    <div className="flex flex-col gap-5">
      <Markdown>{problem.solution.explanation}</Markdown>
      {!file && <NotWritten what="The reference solution" language={problem.language} />}
      {file && (
        <section aria-label="Reference files" className="flex flex-col gap-2">
          <div role="group" aria-label="Reference file" className={CHOICE_GROUP}>
            {files.map((f) => (
              <Choice key={f.name} active={f.name === file.name} onClick={() => setSelected(f.name)}>
                {f.name}
              </Choice>
            ))}
          </div>
          <div className="h-[28rem]">
            <CodeView code={file.content} label={`Reference ${file.name}`} language={problem.language} />
          </div>
        </section>
      )}
    </div>
  );
}

function SingleSolution({ problem }: { problem: ProblemDetail }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {problem.pattern && (
          <span className="rounded-sm border border-accent/40 px-2 py-0.5 text-xs text-accent">{problem.pattern}</span>
        )}
        {problem.complexity && <ComplexityChips time={problem.complexity.time} space={problem.complexity.space} />}
      </div>
      <Walkthrough problem={problem} code={problem.solution.code} title="Solution walkthrough" what="This solution" />
      <Markdown>{problem.solution.explanation}</Markdown>
    </div>
  );
}

function Approaches({ problem }: { problem: ProblemDetail }) {
  const [selected, setSelected] = useState(BEST);
  const rows = approachRows(problem);
  const current: Approach | undefined = problem.solution.approaches.find((a) => a.id === selected);
  const row = rows.find((r) => r.id === selected) ?? rows[rows.length - 1];

  return (
    <div className="flex flex-col gap-5">
      <Comparison rows={rows} selected={selected} onSelect={setSelected} />
      {problem.solution.bestWhy && (
        <p className="rounded-xl border border-accent/30 bg-accent-soft px-3.5 py-3 text-xs leading-relaxed text-fg">
          <strong className="font-semibold text-accent">Why it is the best. </strong>
          {problem.solution.bestWhy}
        </p>
      )}
      <section aria-label={`${row.title} walkthrough`} className="flex flex-col gap-3">
        <header className="flex flex-wrap items-center gap-2">
          <h3 className="mr-1 text-sm font-semibold text-fg">{row.title}</h3>
          <ComplexityChips time={row.time} space={row.space} />
          <VerdictBadge row={row} />
        </header>
        {current && <VerdictNote approach={current} />}
        <Walkthrough
          problem={problem}
          approach={current?.id}
          code={current?.code ?? problem.solution.code}
          title={`${row.title} walkthrough`}
          what={current ? 'This approach' : 'This solution'}
        />
      </section>
      <Markdown>{current?.explanation ?? problem.solution.explanation}</Markdown>
    </div>
  );
}

function approachRows(problem: ProblemDetail): Row[] {
  const alternatives = problem.solution.approaches.map((a) => ({
    id: a.id,
    title: a.title,
    time: a.time,
    space: a.space,
    tle: a.tle,
    oom: a.oom,
    best: false,
  }));
  const best = {
    id: BEST,
    title: problem.solution.bestTitle ?? problem.pattern ?? 'Best approach',
    time: problem.complexity?.time ?? '',
    space: problem.complexity?.space ?? '',
    tle: false,
    oom: false,
    best: true,
  };
  return [...alternatives, best];
}

function Comparison({ rows, selected, onSelect }: { rows: Row[]; selected: string; onSelect: (id: string) => void }) {
  return (
    <section aria-label="Compare approaches" className="overflow-hidden rounded-xl border border-line">
      <div
        aria-hidden="true"
        className="hidden gap-3 border-b border-line bg-panel-2 px-3 py-2 text-xs text-fg-3 sm:grid sm:grid-cols-[minmax(0,1fr)_7rem_6rem_6.5rem]"
      >
        <span>Approach</span>
        <span>Time</span>
        <span>Space</span>
        <span className="text-right">Verdict</span>
      </div>
      <div role="radiogroup" aria-label="Approach to show">
        {rows.map((row) => (
          <button
            key={row.id}
            type="button"
            role="radio"
            aria-checked={row.id === selected}
            onClick={() => onSelect(row.id)}
            className={`flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 text-left last:border-b-0 sm:grid sm:grid-cols-[minmax(0,1fr)_7rem_6rem_6.5rem] ${
              row.id === selected ? 'bg-raised' : 'hover:bg-panel-2'
            }`}
          >
            <span className="flex min-w-0 basis-full items-center gap-2 text-xs font-medium text-fg sm:basis-auto">
              <span
                aria-hidden="true"
                className={`size-1.5 shrink-0 rounded-full ${row.id === selected ? 'bg-accent' : 'bg-line-strong'}`}
              />
              {row.title}
            </span>
            <span className="font-mono text-xs text-fg-2">
              <span className="text-fg-3 sm:hidden">time </span>
              {row.time}
            </span>
            <span className="font-mono text-xs text-fg-2">
              <span className="text-fg-3 sm:hidden">space </span>
              {row.space}
            </span>
            <span className="ml-auto flex sm:ml-0 sm:justify-end">
              <VerdictBadge row={row} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

function VerdictBadge({ row }: { row: Row }) {
  if (row.best) {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-accent px-1.5 py-px text-xs font-semibold text-accent-ink">
        <Icon name="check" size={11} />
        Best
      </span>
    );
  }
  if (row.tle || row.oom) {
    return (
      <span className="rounded-sm border border-bad/50 px-1.5 py-px text-xs font-medium whitespace-nowrap text-bad">
        {row.oom ? 'Out of memory' : 'Times out'}
      </span>
    );
  }
  return <span className="rounded-sm border border-line px-1.5 py-px text-xs text-fg-2">Accepted</span>;
}

function VerdictNote({ approach }: { approach: Approach }) {
  const fails = approach.tle || approach.oom;
  const proof = approach.oom ? 'runs out of memory on the large ones' : 'hits the time limit on the large ones';
  return (
    <p className={`rounded-lg border px-3 py-2 text-xs leading-relaxed text-fg ${fails ? 'border-bad/30 bg-bad/8' : 'border-line bg-panel-2'}`}>
      <strong className={`font-semibold ${fails ? 'text-bad' : 'text-fg'}`}>Why it is not the best. </strong>
      {approach.verdict}
      {fails && ` The judge confirms it: this code passes the small tests, then ${proof}.`}
    </p>
  );
}

function ComplexityChips({ time, space }: { time: string; space: string }) {
  return (
    <>
      <span className="rounded-sm border border-line px-2 py-0.5 font-mono text-xs text-fg-2">time {time}</span>
      <span className="rounded-sm border border-line px-2 py-0.5 font-mono text-xs text-fg-2">space {space}</span>
    </>
  );
}

function Walkthrough({
  problem,
  approach,
  code,
  title,
  what,
}: {
  problem: ProblemDetail;
  approach?: string;
  code: string;
  title: string;
  what: string;
}) {
  const tracedInJava = problem.language === DEFAULT_LANGUAGE;
  const [choice, setChoice] = useState<number | 'custom'>(0);
  const [draft, setDraft] = useState<DraftInput>(() => draftFrom(problem.examples[0]?.input ?? {}));
  const custom = useMemo(() => parseDraft(draft, (problem.signature?.params ?? NO_PARAMS)), [draft, (problem.signature?.params ?? NO_PARAMS)]);
  const input: Record<string, Json> | null = choice === 'custom' ? custom.value : (problem.examples[choice]?.input ?? null);

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Input for the animation" className={CHOICE_GROUP}>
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
          <InputFields params={(problem.signature?.params ?? NO_PARAMS)} draft={draft} onChange={setDraft} idPrefix="solution-input" />
          {custom.error && <p className="mt-2 text-xs text-bad">{custom.error}</p>}
        </div>
      )}
      {input && <ReferencePlayer slug={problem.slug} approach={approach} input={input} code={tracedInJava ? code : undefined} title={title} />}
      {!tracedInJava && <SolutionCode code={code} language={problem.language} what={what} />}
    </div>
  );
}

function SolutionCode({ code, language, what }: { code: string; language: LanguageId; what: string }) {
  const name = languageName(language);
  if (!code.trim()) return <NotWritten what={what} language={language} />;
  return (
    <section aria-label={`${name} code`} className="flex flex-col gap-2">
      <h4 className="text-xs font-semibold text-fg-2">{name} code</h4>
      <div className="max-h-[28rem] overflow-auto rounded-md">
        <CodeView code={code} label={`${name} code`} language={language} />
      </div>
    </section>
  );
}

function NotWritten({ what, language }: { what: string; language: LanguageId }) {
  return (
    <p className="rounded-lg border border-line bg-panel-2 px-3 py-2 text-xs text-fg-2">
      {what} is not written in {languageName(language)} yet.
    </p>
  );
}
