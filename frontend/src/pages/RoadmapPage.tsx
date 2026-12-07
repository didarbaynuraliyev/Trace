import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, loadRoadmap } from '../api/client';
import type { Category, ProblemSummary, Roadmap, Stats, SystemInfo } from '../api/types';
import { PrepBar } from '../components/PrepBar';
import { CHOICE_GROUP, Choice, DifficultyBadge, ErrorBox, StatusIcon, buttonClass } from '../components/ui';
import { formatHours } from '../lib/format';
import { DEFAULT_LANGUAGE, languageName, offeredLanguages, preferredLanguage, rememberLanguage, type LanguageId } from '../lib/languages';
import {
  ALL_TOPICS,
  knownTopic,
  nextProblem,
  solvedIn,
  tryAgain,
  visibleTopics,
  workedOn,
  type DifficultyFilter,
  type Placed,
  type StatusFilter,
} from '../lib/practiceList';
import { readStored, writeStored } from '../lib/storage';
import { useAsync } from '../lib/useAsync';

export function RoadmapPage() {
  const [language, setLanguage] = useState<LanguageId>(preferredLanguage);
  const roadmap = useAsync(() => loadRoadmap(language), [language]);
  const system = useAsync(() => api.system(), []);
  const choose = (next: LanguageId) => {
    rememberLanguage(next);
    setLanguage(next);
  };
  useEffect(() => {
    document.title = 'Practice | Hone';
  }, []);

  return (
    <div className="min-h-full">
      <PrepBar />
      <main className="mx-auto max-w-[76rem] px-6 pt-9 pb-14 max-md:px-4 max-md:pt-6">
        {roadmap.loading && !roadmap.data && (
          <p role="status" className="text-sm text-fg-3">
            Loading the problems…
          </p>
        )}
        {roadmap.error && <ErrorBox message={roadmap.error} onRetry={roadmap.reload} />}
        {roadmap.data && <RoadmapContent roadmap={roadmap.data} system={system.data} onLanguage={choose} />}
      </main>
    </div>
  );
}

const DIFFICULTIES: { value: DifficultyFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

const STATUSES: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'Not started' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'solved', label: 'Solved' },
];

function useStoredChoice<T extends string>(key: string, choices: { value: T }[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    const stored = readStored(key);
    return choices.find((c) => c.value === stored)?.value ?? fallback;
  });
  const choose = (next: T) => {
    writeStored(key, next);
    setValue(next);
  };
  return [value, choose] as const;
}

function RoadmapContent({
  roadmap,
  system,
  onLanguage,
}: {
  roadmap: Roadmap;
  system: SystemInfo | null;
  onLanguage: (language: LanguageId) => void;
}) {
  const { categories } = roadmap;
  const next = nextProblem(categories);
  const again = tryAgain(categories, next?.problem.slug);
  const [params, setParams] = useSearchParams();
  const fromOldLink = window.location.hash.startsWith('#cat-') ? decodeURIComponent(window.location.hash.slice(5)) : undefined;
  const topic =
    knownTopic(categories, params.get('topic')) ?? knownTopic(categories, fromOldLink) ?? next?.topic.id ?? categories[0]?.id ?? ALL_TOPICS;
  const [difficulty, setDifficulty] = useStoredChoice('trace.difficulty', DIFFICULTIES, 'all');
  const [status, setStatus] = useStoredChoice('trace.status', STATUSES, 'all');
  const [query, setQuery] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  const chooseTopic = (id: string, reveal: boolean) => {
    setParams(
      (current) => {
        const updated = new URLSearchParams(current);
        updated.set('topic', id);
        return updated;
      },
      { replace: true },
    );
    if (reveal) requestAnimationFrame(() => heading.current?.scrollIntoView({ block: 'nearest' }));
  };

  const clearFilters = () => {
    setDifficulty('all');
    setStatus('all');
    setQuery('');
  };

  return (
    <>
      <section className="grid overflow-hidden rounded-lg border border-line bg-panel min-[62rem]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Today roadmap={roadmap} next={next} again={again} system={system} onLanguage={onLanguage} />
        <TopicMap categories={categories} stats={roadmap.stats} selected={topic} onSelect={(id) => chooseTopic(id, true)} />
      </section>
      <ProblemTable
        categories={categories}
        topic={topic}
        filters={{ topic, difficulty, status, query }}
        language={roadmap.language}
        heading={heading}
        onTopic={(id) => chooseTopic(id, false)}
        onDifficulty={setDifficulty}
        onStatus={setStatus}
        onQuery={setQuery}
        onClear={clearFilters}
      />
    </>
  );
}

interface TodayProps {
  roadmap: Roadmap;
  next: Placed | undefined;
  again: Placed | undefined;
  system: SystemInfo | null;
  onLanguage: (language: LanguageId) => void;
}

function Today({ roadmap, next, again, system, onLanguage }: TodayProps) {
  const { stats, language } = roadmap;
  const name = languageName(language);
  const choices = offeredLanguages(roadmap.languages);
  return (
    <div className="grid content-start gap-4 border-line p-6 max-[62rem]:border-b min-[62rem]:border-r">
      <h1 className="text-xxl font-semibold tracking-[-0.02em]">Practice</h1>
      <p className="text-fg-2">Solve in {name}, watch the algorithm move, and open a hint only when you need one.</p>
      {choices.length > 1 && (
        <ChoiceRow label="Language" choices={choices.map((l) => ({ value: l.id, label: l.name }))} value={language} onChange={onLanguage} />
      )}
      <ReadyNote stats={stats} language={language} />
      {next ? (
        <Link
          to={`/p/${next.problem.slug}`}
          className="grid gap-0.5 rounded-md border border-line bg-panel-2 px-4 py-3 text-fg hover:border-line-strong"
        >
          <span className="text-sm text-fg-3">{next.problem.status === 'attempted' ? 'Continue solving' : 'Next to solve'}</span>
          <strong className="font-serif text-lg font-semibold">{next.problem.title}</strong>
          <span className="text-sm text-fg-3">
            {next.topic.title}, {next.problem.difficulty}
          </span>
        </Link>
      ) : (
        <p className="text-sm text-fg-2">Every available problem is solved.</p>
      )}
      {again && <TryAgain again={again} />}
      {system && <p className="text-sm text-fg-3">{runnerNote(system, language)}</p>}
    </div>
  );
}

function ReadyNote({ stats, language }: { stats: Stats; language: LanguageId }) {
  const ready = language === DEFAULT_LANGUAGE ? 'ready' : `ready in ${languageName(language)}`;
  return (
    <p className="text-sm text-fg-3">
      {stats.solved} solved, {stats.solvedClean} of them without hints. {stats.attempted} attempted. {formatHours(stats.timeSpentSec)} of practice.
      {stats.available < stats.total && ` ${stats.available} of ${stats.total} problems are ${ready}.`}
    </p>
  );
}

function TryAgain({ again }: { again: Placed }) {
  const when = workedOn(again.problem.updatedAt);
  return (
    <Link to={`/p/${again.problem.slug}`} className="grid gap-0.5 rounded-md border border-line px-4 py-2.5 text-fg hover:border-line-strong">
      <span className="text-sm text-fg-3">Try again</span>
      <strong className="font-medium">{again.problem.title}</strong>
      <span className="text-xs text-fg-3">
        {again.topic.title}, {again.problem.difficulty}
        {when && `, worked on ${when.toLowerCase()}`}
      </span>
    </Link>
  );
}

function runnerNote(system: SystemInfo, language: LanguageId): string {
  if (system.runner.startsWith('docker')) return 'Your code runs in a Docker sandbox.';
  const here = `Your code runs on this computer with ${system.runner.replace(/^local /, '')}`;
  return system.languages.includes(language) ? `${here}.` : `${here}, which runs Java only.`;
}

const MAP_ROW =
  'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-sm px-2 py-1 text-left md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_5.5rem]';
const mapRowState = (on: boolean) => (on ? 'bg-raised shadow-[inset_3px_0_0_var(--color-accent)]' : 'hover:bg-panel-2');
const mapTitleState = (on: boolean) => (on ? 'font-semibold text-fg' : 'text-fg-2');

function TopicMap({
  categories,
  stats,
  selected,
  onSelect,
}: {
  categories: Category[];
  stats: Stats;
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid content-start gap-4 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="text-lg font-semibold">
          {stats.solved} of {stats.total} solved
        </h2>
        <p className="flex flex-wrap gap-4 text-xs text-fg-3" aria-hidden="true">
          <span className="inline-flex items-center gap-2">
            <i className="map-cell is-attempted" /> attempted
          </span>
          <span className="inline-flex items-center gap-2">
            <i className="map-cell is-solved" /> solved
          </span>
        </p>
      </div>
      <ul className="-mx-2 grid gap-0.5" aria-label="Topics">
        {categories.map((category) => {
          const on = category.id === selected;
          return (
            <li key={category.id}>
              <button type="button" aria-pressed={on} onClick={() => onSelect(category.id)} className={`${MAP_ROW} ${mapRowState(on)}`}>
                <span className={`truncate text-sm ${mapTitleState(on)}`}>{category.title}</span>
                <span className="col-span-2 row-start-2 flex flex-wrap gap-[3px] md:col-span-1 md:row-start-1 md:col-start-2" aria-hidden="true">
                  {category.problems.map((p) => (
                    <span key={p.slug} className={`map-cell is-${p.status}`} title={p.title} />
                  ))}
                </span>
                <small className="text-right text-xs whitespace-nowrap tabular-nums text-fg-3">
                  {solvedIn(category.problems)} of {category.problems.length}
                </small>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            aria-pressed={selected === ALL_TOPICS}
            onClick={() => onSelect(ALL_TOPICS)}
            className={`${MAP_ROW} ${mapRowState(selected === ALL_TOPICS)}`}
          >
            <span className={`truncate text-sm ${mapTitleState(selected === ALL_TOPICS)}`}>All topics</span>
            <span className="max-md:hidden" />
            <small className="text-right text-xs whitespace-nowrap tabular-nums text-fg-3">
              {stats.solved} of {stats.total}
            </small>
          </button>
        </li>
      </ul>
    </div>
  );
}

interface TableProps {
  categories: Category[];
  language: LanguageId;
  topic: string;
  filters: {
    topic: string;
    difficulty: DifficultyFilter;
    status: StatusFilter;
    query: string;
  };
  heading: RefObject<HTMLHeadingElement | null>;
  onTopic: (id: string) => void;
  onDifficulty: (value: DifficultyFilter) => void;
  onStatus: (value: StatusFilter) => void;
  onQuery: (value: string) => void;
  onClear: () => void;
}

function ProblemTable({ categories, language, topic, filters, heading, onTopic, onDifficulty, onStatus, onQuery, onClear }: TableProps) {
  const all = topic === ALL_TOPICS;
  const chosen = categories.find((c) => c.id === topic);
  const scope = chosen ? chosen.problems : categories.flatMap((c) => c.problems);
  const shown = visibleTopics(categories, filters);
  const empty = shown.every((t) => t.problems.length === 0);
  const filtered = filters.difficulty !== 'all' || filters.status !== 'all' || filters.query.trim() !== '';

  return (
    <section className="mt-14 grid gap-4" aria-labelledby="problems-title">
      <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 ref={heading} id="problems-title" className="text-xl font-semibold">
          {chosen?.title ?? 'All topics'}
        </h2>
        <span className="text-sm tabular-nums text-fg-3">
          {solvedIn(scope)} of {scope.length} solved
        </span>
      </header>
      {chosen && <p className="max-w-[46rem] text-fg-2">{chosen.summary}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <label className="flex items-center gap-2 text-sm text-fg-3">
          Topic
          <select
            value={topic}
            onChange={(e) => onTopic(e.target.value)}
            className="h-10 max-w-[16rem] rounded-md border border-line-strong bg-raised px-2 text-sm text-fg"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
            <option value={ALL_TOPICS}>All topics</option>
          </select>
        </label>
        <ChoiceRow label="Difficulty" choices={DIFFICULTIES} value={filters.difficulty} onChange={onDifficulty} />
        <ChoiceRow label="Status" choices={STATUSES} value={filters.status} onChange={onStatus} />
        <label className="relative">
          <span className="sr-only">Search problems</span>
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onQuery(e.target.value.slice(0, 80))}
            placeholder="Search problems"
            className="h-10 w-56 rounded-md border border-line-strong bg-raised px-3 text-sm text-fg placeholder:text-fg-3"
          />
        </label>
      </div>
      {empty ? (
        <div className="grid justify-items-start gap-3 border-t border-line-strong pt-4">
          <p className="text-sm text-fg-2">{chosen ? `No problems in ${chosen.title} match these filters.` : 'No problems match these filters.'}</p>
          {filtered && (
            <button type="button" onClick={onClear} className={buttonClass()}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">{chosen ? `Problems in ${chosen.title}` : 'Problems in all topics'}</caption>
          <thead className="border-b border-line-strong text-xs text-fg-3">
            <tr>
              <th scope="col" className="w-[8.5rem] py-2 pr-3 font-normal max-sm:w-8">
                <span className="max-sm:sr-only">Status</span>
              </th>
              <th scope="col" className="w-12 py-2 pr-3 font-normal max-sm:hidden">
                No.
              </th>
              <th scope="col" className="py-2 pr-3 font-normal">
                Problem
              </th>
              <th scope="col" className="w-24 py-2 pr-3 font-normal max-sm:hidden">
                Difficulty
              </th>
              <th scope="col" className="w-28 py-2 pr-3 font-normal max-md:hidden">
                Approaches
              </th>
              <th scope="col" className="w-32 py-2 text-right font-normal max-md:hidden">
                Last worked on
              </th>
            </tr>
          </thead>
          {shown.map((group) => {
            const full = categories.find((c) => c.id === group.id)?.problems ?? group.problems;
            return (
              <tbody key={group.id}>
                {all && (
                  <tr>
                    <th scope="rowgroup" colSpan={6} className="pt-7 pb-2 text-left font-normal">
                      <span className="text-lg font-semibold text-fg">{group.title}</span>
                      <span className="ml-3 text-xs tabular-nums text-fg-3">
                        {solvedIn(full)} of {full.length} solved
                      </span>
                    </th>
                  </tr>
                )}
                {group.problems.map((p) => (
                  <ProblemRow key={p.slug} problem={p} language={language} />
                ))}
              </tbody>
            );
          })}
        </table>
      )}
    </section>
  );
}

function ChoiceRow<T extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center gap-2 text-sm text-fg-3">
      <span id={`filter-${label}`}>{label}</span>
      <div role="radiogroup" aria-labelledby={`filter-${label}`} className={CHOICE_GROUP}>
        {choices.map((c) => (
          <Choice key={c.value} active={value === c.value} onClick={() => onChange(c.value)}>
            {c.label}
          </Choice>
        ))}
      </div>
    </div>
  );
}

const STATUS_WORD: Record<ProblemSummary['status'], string> = {
  new: 'Not started',
  attempted: 'Attempted',
  solved: 'Solved',
};

function ProblemRow({ problem, language }: { problem: ProblemSummary; language: LanguageId }) {
  const when = workedOn(problem.updatedAt);
  const elsewhere = problem.available && !problem.availableInLanguage;
  const word = problem.status === 'solved' && problem.solvedClean ? 'Clean solve' : STATUS_WORD[problem.status];
  return (
    <tr className="border-b border-line align-top">
      <td className="py-2.5 pr-3">
        <span className="inline-flex items-center gap-2 pt-[0.2rem]">
          <StatusIcon status={problem.status} clean={problem.solvedClean} />
          <span aria-hidden="true" className="text-sm text-fg-3 max-sm:hidden">
            {word}
          </span>
        </span>
      </td>
      <td className="py-2.5 pr-3 text-xs leading-[1.72rem] tabular-nums text-fg-3 max-sm:hidden">{problem.number}</td>
      <td className="py-2.5 pr-3">
        {problem.available ? (
          <Link to={`/p/${problem.slug}`} className={`font-medium text-pretty hover:underline ${elsewhere ? 'text-fg-2' : 'text-fg'}`}>
            {problem.title}
          </Link>
        ) : (
          <span className="text-fg-3">{problem.title}</span>
        )}
        {elsewhere && (
          <span className="ml-2 inline-block rounded-sm border border-line px-1.5 text-xs whitespace-nowrap text-fg-3">
            Not in {languageName(language)} yet
          </span>
        )}
        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-fg-3 sm:hidden">
          {problem.available ? <DifficultyBadge difficulty={problem.difficulty} /> : 'soon'}
          {problem.kind === 'project' && <span>Project</span>}
          {when && <span>{when}</span>}
        </span>
      </td>
      <td className="py-2.5 pr-3 max-sm:hidden">
        {problem.available ? (
          <DifficultyBadge difficulty={problem.difficulty} />
        ) : (
          <span className="rounded-sm border border-line px-1.5 text-xs text-fg-3">soon</span>
        )}
      </td>
      <td className="py-2.5 pr-3 text-sm tabular-nums text-fg-3 max-md:hidden">
        {problem.kind === 'project' ? 'Project' : problem.approaches > 1 ? `${problem.approaches} approaches` : ''}
      </td>
      <td className="py-2.5 text-right text-sm text-fg-3 max-md:hidden">{when}</td>
    </tr>
  );
}
