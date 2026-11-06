import { describe, expect, it } from 'vitest';
import type { TraceFn } from './api';
import type { Frame } from './types';
import { runTrace } from './run';

const counting: TraceFn<{ n: number }> = function* ({ n }, v) {
  const vars = v.vars();
  for (let i = 1; i <= n; i++) {
    vars.set('i', i).mark('i', 'active');
    yield v.frame(1, `step ${i}`);
  }
  return n;
};

const hiding: TraceFn<{ n: number }> = function* ({ n }, v) {
  const vars = v.vars();
  let last: Frame | null = null;
  for (let i = 1; i <= n; i++) {
    vars.set('i', i);
    const frame = v.frame(1, `step ${i}`);
    if (i <= 3) yield frame;
    else last = frame;
  }
  if (last) yield last;
  return n;
};

const endless: TraceFn<Record<string, never>> = function* (_, v) {
  const vars = v.vars();
  for (let i = 0; ; i++) {
    vars.set('i', i);
    yield v.frame(1, `step ${i}`);
  }
};

const valueOf = (frame: Frame) => {
  const item = frame.items.find((it) => it.kind === 'vars');
  return item?.kind === 'vars' ? item.vars.find(([name]) => name === 'i')?.[1] : undefined;
};

describe('runTrace', () => {
  it('keeps every frame of a short trace', () => {
    const run = runTrace(counting, { n: 5 });

    expect(run.frames).toHaveLength(5);
    expect(run.result).toBe(5);
    expect(run.truncated).toBe(false);
    expect(run.frames[4].note).toBe('step 5');
  });

  it('skips frames past the budget but still shows the true last step', () => {
    const run = runTrace(counting, { n: 100 }, { frames: 10 });

    expect(run.result).toBe(100);
    expect(run.frames).toHaveLength(11);
    const last = run.frames[10];
    expect(last.note).toBe('Skipped 89 steps to keep this big input fast. step 100');
    expect(valueOf(last)).toBe(100);
    expect(last.items.find((it) => it.kind === 'vars')?.marks).toEqual({ i: 'active' });
  });

  it('counts frames that the trace itself hid', () => {
    const run = runTrace(hiding, { n: 50 }, { frames: 10 });

    expect(run.frames.map((f) => f.note).slice(0, 3)).toEqual(['step 1', 'step 2', 'step 3']);
    expect(run.frames[3].note).toBe('Skipped 46 steps to keep this big input fast. step 50');
    expect(valueOf(run.frames[3])).toBe(50);
  });

  it('stops a trace that runs too long and says so', () => {
    const run = runTrace(endless, {}, { frames: 5, ms: 50 });

    expect(run.truncated).toBe(true);
    expect(run.result).toBeUndefined();
    expect(run.frames).toHaveLength(6);
    expect(run.frames[5].note).toMatch(/^Stopped after skipping [\d,]+ steps to keep the page responsive/);
  });
});
