import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Category, ProblemSummary, Roadmap, Stats } from '../api/types';
import { HoneLink, Logo, ThemeMenu } from '../components/Brand';
import { Icon } from '../components/Icon';
import { DifficultyBadge, ErrorBox, Spinner, StatusIcon } from '../components/ui';
import { formatHours } from '../lib/format';
import { readStored, writeStored } from '../lib/storage';
import { useAsync } from '../lib/useAsync';

export function RoadmapPage() {
  const roadmap = useAsync(() => api.roadmap(), []);
  const system = useAsync(() => api.system(), []);

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Logo />
          <div className="flex items-center gap-2">
            {system.data && (
              <span className="hidden rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-fg-3 sm:inline">
                runner: {system.data.runner}
              </span>
            )}
            <HoneLink />
            <ThemeMenu />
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
  const all = roadmap.categories.flatMap((c) => c.problems);
  const next = all.find((p) => p.available && p.status !== 'solved');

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
      <Hero stats={roadmap.stats} next={next} />
      <div className="mt-10 mb-5 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-lg font-semibold">Roadmap</h2>
        <label className="relative">
          <span className="sr-only">Search problems</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 80))}
            placeholder="Search problems"
            className="h-9 w-56 rounded-lg border border-line bg-panel px-3 text-sm text-fg placeholder:text-fg-3"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-fg-2">
          <input type="checkbox" checked={hideUpcoming} onChange={toggleUpcoming} className="accent-[var(--c-accent)]" />
          Only available
        </label>
      </div>
      {categories.length === 0 ? (
        <p className="rounded-xl border border-line bg-panel p-8 text-center text-sm text-fg-3">No problems match your search.</p>
      ) : (
        <div className="gap-4 lg:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
          {categories.map((category, index) => (
            <CategoryCard key={category.id} category={category} index={index} full={roadmap.categories.find((c) => c.id === category.id)!} />
          ))}
        </div>
      )}
    </>
  );
}

function Hero({ stats, next }: { stats: Stats; next: ProblemSummary | undefined }) {
  return (
    <section className="mt-10 grid gap-6 rounded-2xl border border-line bg-panel p-6 md:grid-cols-[auto_1fr] md:items-center md:p-8">
      <ProgressRing value={stats.solved} total={stats.total} />
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">NeetCode 150, one step at a time</h1>
        <p className="mt-2 max-w-xl text-sm text-fg-2">
          Solve in Java, watch the algorithm move, and only peek at hints when you need them. {stats.available} of{' '}
          {stats.total} problems are ready.
        </p>
        <dl className="mt-5 flex flex-wrap gap-2">
          <Stat label="solved without hints" value={stats.solvedClean} />
          <Stat label="attempted" value={stats.attempted} />
          <Stat label="practiced" value={formatHours(stats.timeSpentSec)} />
        </dl>
        {next && (
          <Link
            to={`/p/${next.slug}`}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-accent-ink transition hover:brightness-110"
          >
            {next.status === 'attempted' ? 'Continue' : 'Start'}: {next.title}
            <Icon name="next" size={16} />
          </Link>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-line bg-panel-2 px-3 py-2">
      <dt className="text-[11px] text-fg-3">{label}</dt>
      <dd className="font-mono text-base font-semibold text-fg">{value}</dd>
    </div>
  );
}

function ProgressRing({ value, total }: { value: number; total: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const ratio = total ? value / total : 0;
  return (
    <div className="relative mx-auto size-36" role="img" aria-label={`${value} of ${total} problems solved`}>
      <svg viewBox="0 0 128 128" className="size-full -rotate-90">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="var(--c-raised)" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          stroke="var(--c-accent)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          style={{ transition: 'stroke-dashoffset 600ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-semibold">{value}</span>
        <span className="text-xs text-fg-3">of {total} solved</span>
      </div>
    </div>
  );
}

function CategoryCard({ category, full, index }: { category: Category; full: Category; index: number }) {
  const solved = full.problems.filter((p) => p.status === 'solved').length;
  const ready = full.problems.filter((p) => p.available).length;
  return (
    <section className="rounded-xl border border-line bg-panel p-4" aria-labelledby={`cat-${category.id}`}>
      <header className="flex items-start gap-3">
        <span className="mt-0.5 font-mono text-xs text-fg-3">{String(index + 1).padStart(2, '0')}</span>
        <div className="min-w-0 flex-1">
          <h3 id={`cat-${category.id}`} className="font-semibold">
            {category.title}
          </h3>
          <p className="mt-0.5 text-xs text-fg-3">{category.summary}</p>
        </div>
        <span className="font-mono text-xs text-fg-2">
          {solved}/{full.problems.length}
        </span>
      </header>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-raised" aria-hidden="true">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${(solved / full.problems.length) * 100}%` }} />
      </div>
      {ready === 0 && <p className="mt-3 text-xs text-fg-3">Coming soon</p>}
      <ul className="mt-2 divide-y divide-line">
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
      <span className="w-7 shrink-0 font-mono text-[11px] leading-5 text-fg-3">{problem.number}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2.5">
        <span className="min-w-0 text-pretty sm:flex-1">{problem.title}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          {problem.approaches > 1 && (
            <span
              title={`${problem.approaches} approaches, ranked`}
              className="rounded-full border border-accent/40 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-accent"
            >
              {problem.approaches} approaches
            </span>
          )}
          {problem.available ? (
            <DifficultyBadge difficulty={problem.difficulty} className="w-16 text-center" />
          ) : (
            <span className="w-16 rounded-full border border-line px-2 py-0.5 text-center text-[10px] text-fg-3">soon</span>
          )}
        </span>
      </span>
    </>
  );
  if (!problem.available) {
    return <div className="flex items-start gap-2.5 py-2 text-sm text-fg-3">{content}</div>;
  }
  return (
    <Link
      to={`/p/${problem.slug}`}
      className="-mx-2 flex items-start gap-2.5 rounded-md px-2 py-2 text-sm text-fg transition hover:bg-raised"
    >
      {content}
    </Link>
  );
}
