import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CodeView } from '../../components/CodeView';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/ui';
import type { Frame } from '../types';
import { SceneView } from './SceneView';

const SPEEDS = [0.5, 1, 2, 4];
const BASE_DELAY_MS = 1100;

function useDocked(mounted: boolean) {
  const dock = useRef<HTMLDivElement>(null);
  const dockEnd = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    const end = dockEnd.current;
    if (!mounted || !end || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      const dockBottom = dock.current?.getBoundingClientRect().bottom ?? 0;
      setDocked(!entry.isIntersecting && entry.boundingClientRect.top > dockBottom + 1);
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [mounted]);

  return { dock, dockEnd, docked };
}

export function Player({
  frames,
  code,
  autoPlay = false,
  errorLine,
  footer,
  title = 'Visualization',
}: {
  frames: Frame[];
  code?: string;
  autoPlay?: boolean;
  errorLine?: number | null;
  footer?: string;
  title?: string;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [speed, setSpeed] = useState(1);
  const last = Math.max(0, frames.length - 1);
  const frame = frames[Math.min(index, last)];
  const { dock, dockEnd, docked } = useDocked(Boolean(frame));

  useEffect(() => {
    setIndex(0);
    setPlaying(autoPlay);
  }, [frames, autoPlay]);

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex((i) => Math.min(last, i + 1)), BASE_DELAY_MS / speed);
    return () => window.clearTimeout(timer);
  }, [playing, index, last, speed]);

  const clamp = (i: number) => Math.max(0, Math.min(last, i));
  const go = (i: number) => {
    setPlaying(false);
    setIndex(clamp(i));
  };
  const stepBy = (delta: number) => {
    setPlaying(false);
    setIndex((i) => clamp(i + delta));
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    const actions: Record<string, () => void> = {
      ArrowRight: () => stepBy(1),
      ArrowLeft: () => stepBy(-1),
      Home: () => go(0),
      End: () => go(last),
      ' ': () => setPlaying((p) => !p && index < last),
    };
    const action = actions[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  };

  if (!frame) return <p className="text-sm text-fg-3">Nothing to show for this input.</p>;

  return (
    <div
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label={`${title}. Use arrow keys to step and space to play.`}
      className="@container flex min-h-0 flex-col gap-3 rounded-xl outline-none"
    >
      <div className={`grid min-h-0 gap-4 ${code ? '@3xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]' : ''}`}>
        <div className="min-w-0 overflow-auto rounded-xl border border-line bg-panel p-4">
          <SceneView frame={frame} />
        </div>
        {code && (
          <div className="max-h-[420px] min-h-[220px] min-w-0">
            <CodeView code={code} activeLine={frame.line} errorLine={index === last ? errorLine : null} label="Code being traced" />
          </div>
        )}
      </div>

      <div
        ref={dock}
        data-docked={docked || undefined}
        className="sticky bottom-0 z-10 flex flex-col gap-1.5 rounded-xl border border-line-strong bg-panel-2 px-2 pt-2 pb-1.5 shadow-dock data-docked:after:absolute data-docked:after:-inset-x-px data-docked:after:top-[calc(100%+1px)] data-docked:after:h-5 data-docked:after:bg-[var(--dock-skirt,var(--c-panel))]"
      >
        <p aria-live="polite" className="min-h-9 px-1.5 text-[13.5px] leading-snug text-fg">
          <span className="mr-2 font-mono text-[11px] text-fg-3">
            {index + 1}/{frames.length}
          </span>
          {frame.note}
        </p>

        <div className="flex flex-wrap items-center gap-1">
          <IconButton icon="first" label="First step" onClick={() => go(0)} disabled={index === 0} />
          <IconButton icon="prev" label="Previous step" onClick={() => stepBy(-1)} disabled={index === 0} />
          <button
            type="button"
            onClick={() => (index >= last ? (setIndex(0), setPlaying(true)) : setPlaying((p) => !p))}
            aria-label={playing ? 'Pause' : 'Play'}
            className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-accent-ink transition hover:brightness-110"
          >
            <Icon name={playing ? 'pause' : 'play'} size={15} />
          </button>
          <IconButton icon="next" label="Next step" onClick={() => stepBy(1)} disabled={index >= last} />
          <IconButton icon="last" label="Last step" onClick={() => go(last)} disabled={index >= last} />
          <input
            type="range"
            min={0}
            max={last}
            value={index}
            onChange={(e) => go(Number(e.target.value))}
            aria-label="Step"
            className="mx-2 h-1 min-w-24 flex-1 cursor-pointer accent-[var(--c-accent)]"
          />
          <label className="flex items-center gap-1.5 text-xs text-fg-3">
            Speed
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="h-7 rounded-md border border-line bg-raised px-1.5 text-xs text-fg"
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div ref={dockEnd} aria-hidden="true" className="-mt-3 h-px" />
      {footer && <p className="text-xs text-fg-3">{footer}</p>}
    </div>
  );
}
