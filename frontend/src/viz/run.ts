import type { TraceFn } from './api';
import { createViz, isDeferred, materialize, TraceTimeout } from './builder';
import type { Frame } from './types';

export interface TraceRun {
  frames: Frame[];
  result: unknown;
  error: string | null;
  truncated: boolean;
}

export const MAX_FRAMES = 2500;
export const MAX_CELLS = 3_000_000;
export const MAX_RUN_MS = 4000;

export interface TraceLimits {
  frames?: number;
  cells?: number;
  ms?: number;
}

export function runTrace<I>(trace: TraceFn<I>, input: I, limits: TraceLimits = {}): TraceRun {
  const maxFrames = limits.frames ?? MAX_FRAMES;
  const budget = { frames: maxFrames, cells: limits.cells ?? MAX_CELLS, ms: limits.ms ?? MAX_RUN_MS };
  const tally = { created: 0, deferred: 0 };
  const generator = trace(structuredClone(input), createViz(budget, tally));
  const frames: Frame[] = [];
  let last: Frame | null = null;
  try {
    for (;;) {
      const step = generator.next();
      if (step.done) {
        if (last) frames.push(closing(materialize(last), hiddenSteps(tally, frames), false));
        return { frames, result: step.value, error: null, truncated: false };
      }
      if (isDeferred(step.value) || frames.length >= maxFrames) last = step.value;
      else frames.push(step.value);
    }
  } catch (e) {
    if (e instanceof TraceTimeout) {
      frames.push(closing(materialize(e.last), hiddenSteps(tally, frames), true));
      return { frames, result: undefined, error: null, truncated: true };
    }
    return { frames, result: undefined, error: e instanceof Error ? e.message : String(e), truncated: false };
  }
}

function hiddenSteps(tally: { created: number; deferred: number }, shown: Frame[]): number {
  return tally.created + tally.deferred - shown.length - 1;
}

function closing(frame: Frame, hidden: number, stopped: boolean): Frame {
  if (hidden <= 0 && !stopped) return frame;
  const count = `${hidden.toLocaleString('en-US')} step${hidden === 1 ? '' : 's'}`;
  const prefix = stopped
    ? `Stopped after skipping ${count} to keep the page responsive: this input is too big to animate in full.`
    : `Skipped ${count} to keep this big input fast.`;
  return { ...frame, note: `${prefix} ${frame.note}` };
}

export function framesUntil(frames: Frame[], label: string | null | undefined, fallback = 8): Frame[] {
  if (!label) return frames.slice(0, fallback);
  const at = frames.findIndex((f) => f.label === label);
  return at < 0 ? frames.slice(0, fallback) : frames.slice(0, at + 1);
}
