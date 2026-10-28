import type { TraceFn } from './api';
import { createViz } from './builder';
import type { Frame } from './types';

export interface TraceRun {
  frames: Frame[];
  result: unknown;
  error: string | null;
  truncated: boolean;
}

export const MAX_FRAMES = 2500;

export function runTrace<I>(trace: TraceFn<I>, input: I, maxFrames = MAX_FRAMES): TraceRun {
  const generator = trace(structuredClone(input), createViz());
  const frames: Frame[] = [];
  try {
    for (;;) {
      const step = generator.next();
      if (step.done) return { frames, result: step.value, error: null, truncated: false };
      frames.push(step.value);
      if (frames.length >= maxFrames) return { frames, result: undefined, error: null, truncated: true };
    }
  } catch (e) {
    return { frames, result: undefined, error: e instanceof Error ? e.message : String(e), truncated: false };
  }
}

export function framesUntil(frames: Frame[], label: string | null | undefined, fallback = 8): Frame[] {
  if (!label) return frames.slice(0, fallback);
  const at = frames.findIndex((f) => f.label === label);
  return at < 0 ? frames.slice(0, fallback) : frames.slice(0, at + 1);
}
