import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Category, ProblemSummary, Roadmap, Stats } from '../api/types';
import { AccountButton } from '../components/AccountButton';
import { HoneLink, Logo } from '../components/Brand';
import { DifficultyBadge, ErrorBox, Spinner, StatusIcon } from '../components/ui';
import { formatHours } from '../lib/format';
import { readStored, writeStored } from '../lib/storage';
import { useAsync } from '../lib/useAsync';

export function RoadmapPage() {
  const roadmap = useAsync(() => api.roadmap(), []);
  const system = useAsync(() => api.system(), []);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-line bg-bg">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Logo />
          <div className="flex items-center gap-3">
            {system.data && <span className="hidden text-xs text-fg-3 sm:inline">Runner: {system.data.runner}</span>}
            <HoneLink />
            <AccountButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-20">
        {roadmap.loading && !roadmap.data && (
          <div className="flex justify-center py-24">
            <Spinner label="Loading the roadmap" />
          </div>
        )}
        {roadmap.error && (
          <div className="py-16">
            <ErrorBox message={roadmap.error} onRetry={roadmap.reload} />
          </div>
        )}
        {roadmap.data && <RoadmapContent roadmap={roadmap.data} />}
      </main>
    </div>
  );
}

function RoadmapContent({ roadmap }: { roadmap: Roadmap }) {
  const [query, setQuery] = useState('');
  const [hideUpcoming, setHideUpcoming] = useState(() => readStored('trace.hideUpcoming') === 'true');
  const next = roadmap.categories
    .flatMap((category) => category.problems.map((problem) => ({ problem, topic: category.title })))
    .find(({ problem }) => problem.available && problem.status !== 'solved');

  const categories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return roadmap.categories
      .map((c) => ({
        ...c,
        problems: c.problems.filter((p) => (!q || p.title.toLowerCase().includes(q)) && (!hideUpcoming || p.available)),
      }))
      .filter((c) => c.problems.length > 0);
  }, [roadmap, query, hideUpcoming]);

  const toggleUpcoming = () => {
    setHideUpcoming((v) => {
      writeStored('trace.hideUpcoming', String(!v));
      return !v;
    });
  };

  return (
    <>
      <section className="mt-8 grid overflow-hidden rounded-lg border border-line bg-panel lg:grid-cols-[5fr_7fr]">
        <Today stats={roadmap.stats} next={next?.problem} topic={next?.topic} />
        <ProgressMap categories={roadmap.categories} stats={roadmap.stats} />
      </section>
      <div className="mt-12 mb-6 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-xl font-semibold">Problems by topic</h2>
        <label className="relative">
          <span className="sr-only">Search problems</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 80))}
            placeholder="Search problems"
            className="h-9 w-56 rounded-md border border-line-strong bg-panel-2 px-3 text-sm text-fg placeholder:text-fg-3"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-fg-2">
          <input type="checkbox" checked={hideUpcoming} onChange={toggleUpcoming} className="accent-[var(--c-accent)]" />
          Only available
        </label>
      </div>
      {categories.length === 0 ? (
        <p className="border-t border-line-strong pt-4 text-sm text-fg-3">No problems match your search.</p>
      ) : (
        <div className="gap-x-10 lg:columns-2 [&>*]:mb-10 [&>*]:break-inside-avoid">
          {categories.map((category) => (
            <CategoryBlock key={category.id} category={category} full={roadmap.categories.find((c) => c.id === category.id)!} />
          ))}
        </div>
      )}
    </>
  );
}

function Today({ stats, next, topic }: { stats: Stats; next: ProblemSummary | undefined; topic: string | undefined }) {
  return (
    <div className="grid content-start gap-4 border-line p-6 max-lg:border-b lg:border-r">
      <h1 className="text-[2.1rem] leading-none font-semibold tracking-[-0.02em]">NeetCode 150 and beyond</h1>
      <p className="text-fg-2">Solve in Java, watch the algorithm move, and open a hint only when you need one.</p>
      <p className="text-sm text-fg-3">
        {stats.solved} solved, {stats.solvedClean} of them without hints. {stats.attempted} attempted.{' '}
        {formatHours(stats.timeSpentSec)} of practice.
        {stats.available < stats.total && ` ${stats.available} of ${stats.total} problems are ready.`}
      </p>
      {next ? (
        <Link to={`/p/${next.slug}`} className="grid gap-0.5 rounded-md border border-line bg-panel-2 px-4 py-3 text-fg hover:border-line-strong">
          <span className="text-xs text-fg-3">{next.status === 'attempted' ? 'Continue' : 'Next to solve'}</span>
          <strong className="font-serif text-lg font-semibold">{next.title}</strong>
          <span className="text-xs text-fg-3">
            {topic}, {next.difficulty}
          </span>
        </Link>
      ) : (
        <p className="text-sm text-fg-2">Every available problem is solved.</p>
      )}
    </div>
  );
}

function ProgressMap({ categories, stats }: { categories: Category[]; stats: Stats }) {
  return (
    <div className="grid content-start gap-4 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className="text-lg font-semibold">
          {stats.solved} of {stats.total} solved
        </h2>
        <p className="flex gap-4 text-xs text-fg-3" aria-hidden="true">
          <span className="inline-flex items-center gap-1.5">
            <i className="map-cell is-attempted" /> attempted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="map-cell is-solved" /> solved
          </span>
        </p>
      </div>
      <ul className="grid gap-1.5">
        {categories.map((category) => {
          const solved = category.problems.filter((p) => p.status === 'solved').length;
          return (
            <li
              key={category.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)_auto]"
            >
              <a href={`#cat-${category.id}`} className="truncate text-[13px] text-fg-2 hover:text-fg hover:underline">
                {category.title}
              </a>
              <span className="col-span-2 row-start-2 flex flex-wrap gap-[3px] sm:col-span-1 sm:row-start-1 sm:col-start-2" aria-hidden="true">
                {category.problems.map((p) => (
                  <span key={p.slug} className={`map-cell is-${p.status}`} title={p.title} />
                ))}
              </span>
              <small className="text-right text-xs tabular-nums text-fg-3">
                {solved}/{category.problems.length}
              </small>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CategoryBlock({ category, full }: { category: Category; full: Category }) {
  const solved = full.problems.filter((p) => p.status === 'solved').length;
  const ready = full.problems.filter((p) => p.available).length;
  return (
    <section className="border-t border-line-strong pt-4" aria-labelledby={`cat-${category.id}`}>
      <header className="flex items-baseline gap-3">
        <h3 id={`cat-${category.id}`} className="min-w-0 flex-1 scroll-mt-20 text-lg font-semibold">
          {category.title}
        </h3>
        <span className="shrink-0 text-xs tabular-nums text-fg-3">
          {solved} of {full.problems.length} solved
        </span>
      </header>
      <p className="mt-1 text-sm text-fg-2">{category.summary}</p>
      {ready === 0 && <p className="mt-2 text-xs text-fg-3">Coming soon</p>}
      <ul className="mt-3 divide-y divide-line border-b border-line">
        {category.problems.map((p) => (
          <li key={p.slug}>
            <ProblemRow problem={p} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProblemRow({ problem }: { problem: ProblemSummary }) {
  const content = (
    <>
      <span className="mt-px shrink-0">
        <StatusIcon status={problem.status} clean={problem.solvedClean} />
      </span>
      <span className="w-8 shrink-0 text-[12px] leading-5 tabular-nums text-fg-3">{problem.number}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5">
        <span className="min-w-0 text-pretty sm:flex-1">{problem.title}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          {problem.approaches > 1 && (
            <span title={`${problem.approaches} approaches, ranked`} className="text-[11px] tabular-nums text-fg-3">
              {problem.approaches} approaches
            </span>
          )}
          {problem.available ? (
            <DifficultyBadge difficulty={problem.difficulty} className="w-16 text-center" />
          ) : (
            <span className="w-16 rounded-sm border border-line px-1.5 text-center text-[11px] text-fg-3">soon</span>
          )}
        </span>
      </span>
    </>
  );
  if (!problem.available) {
    return <div className="flex items-start gap-2.5 py-2 text-sm text-fg-3">{content}</div>;
  }
  return (
    <Link to={`/p/${problem.slug}`} className="-mx-2 flex items-start gap-2.5 rounded-md px-2 py-2 text-sm text-fg hover:bg-raised">
      {content}
    </Link>
  );
}
