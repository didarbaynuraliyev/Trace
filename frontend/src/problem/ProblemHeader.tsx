import { Link } from 'react-router-dom';
import type { ProblemDetail, Progress } from '../api/types';
import { AccountButton } from '../components/AccountButton';
import { HoneLink, Logo } from '../components/Brand';
import { Icon } from '../components/Icon';
import { DifficultyBadge } from '../components/ui';
import { formatDuration, formatHours } from '../lib/format';
import type { TimerState } from './useTimer';

const TARGET_MINUTES = { easy: 15, medium: 25, hard: 40 };

export function ProblemHeader({ problem, progress, timer }: { problem: ProblemDetail; progress: Progress | null; timer: TimerState }) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-panel px-3 sm:gap-3">
      <Logo compact />
      <Link to="/" className="hidden text-[13px] text-fg-3 hover:text-fg sm:inline">
        Roadmap
      </Link>
      <span className="hidden text-fg-3 sm:inline" aria-hidden="true">
        /
      </span>
      <h1 className="min-w-0 truncate font-sans text-[13.5px] font-medium">
        {problem.number}. {problem.title}
      </h1>
      <span className="hidden md:inline">
        <DifficultyBadge difficulty={problem.difficulty} />
      </span>
      <div className="flex-1" />
      <Timer timer={timer} target={TARGET_MINUTES[problem.difficulty] * 60} total={progress?.timeSpentSec ?? 0} />
      <div className="flex-1" />
      <Neighbor to={problem.previous} icon="prev" label="Previous problem" />
      <Neighbor to={problem.next} icon="next" label="Next problem" />
      <HoneLink className="max-sm:hidden" />
      <AccountButton />
    </header>
  );
}

function Neighbor({ to, icon, label }: { to: ProblemDetail['next']; icon: 'prev' | 'next'; label: string }) {
  if (!to) {
    return (
      <span className="inline-flex size-8 shrink-0 items-center justify-center text-fg-3/40" aria-hidden="true">
        <Icon name={icon} />
      </span>
    );
  }
  return (
    <Link
      to={`/p/${to.slug}`}
      aria-label={`${label}: ${to.title}`}
      title={to.title}
      className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-2 hover:bg-raised hover:text-fg"
    >
      <Icon name={icon} />
    </Link>
  );
}

function Timer({ timer, target, total }: { timer: TimerState; target: number; total: number }) {
  const over = timer.elapsed > target;
  return (
    <div
      className="flex shrink-0 items-center gap-1 rounded-lg border border-line bg-panel-2 py-0.5 pr-1 pl-1.5 sm:pl-2.5"
      title={`Target ${target / 60} min · total practice on this problem ${formatHours(total)}`}
    >
      <Icon name="clock" size={14} className={`max-sm:hidden ${over ? 'text-medium' : 'text-fg-3'}`} />
      <span className={`w-12 text-center font-mono text-[13px] tabular-nums ${over ? 'text-medium' : 'text-fg'}`}>
        {formatDuration(timer.elapsed)}
      </span>
      <button
        type="button"
        onClick={timer.toggle}
        aria-label={timer.running ? 'Pause timer' : 'Start timer'}
        className="inline-flex size-6 items-center justify-center rounded text-fg-2 hover:bg-raised hover:text-fg"
      >
        <Icon name={timer.running ? 'pause' : 'play'} size={12} />
      </button>
      <button
        type="button"
        onClick={timer.reset}
        aria-label="Reset timer"
        className="inline-flex size-6 items-center justify-center rounded text-fg-2 hover:bg-raised hover:text-fg max-sm:hidden"
      >
        <Icon name="reset" size={12} />
      </button>
    </div>
  );
}
