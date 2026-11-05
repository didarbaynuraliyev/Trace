import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const GRID_LIMIT = 400;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function quote(text: string): string {
  return text.length > 12 ? `"${text.slice(0, 11)}…"` : `"${text}"`;
}

interface Solved {
  value: number;
  calls: number;
  cells: Map<number, number> | null;
}

interface Ctx {
  v: Viz;
  s: string;
  t: string;
  width: number;
  sArr: ArrayHandle;
  tArr: ArrayHandle;
  asked: GridHandle | null;
  counts: number[];
  vars: VarsHandle;
  stack: SeqHandle;
  solved: Map<number, Solved>;
  value: Int32Array;
  size: Float64Array;
  tally: { calls: number; skipped: boolean };
  budget: { left: number };
  told: { enter: boolean; use: boolean };
}

const name = (i: number, j: number) => `count(${i}, ${j})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function point(ctx: Ctx, i: number, j: number) {
  ctx.sArr.pointer('i', i < ctx.s.length ? i : null);
  ctx.tArr.pointer('j', j < ctx.t.length ? j : null);
}

function add(ctx: Ctx, key: number, times: number) {
  ctx.counts[key] += times;
  const now = ctx.counts[key];
  const i = Math.floor(key / ctx.width);
  const j = key % ctx.width;
  ctx.asked?.set(i, j, now < 1e9 ? now : big(now));
  if (now > 1) ctx.asked?.keep(i, j, 'bad');
}

function merge(into: Map<number, number> | null, from: Map<number, number> | null): Map<number, number> | null {
  if (!into || !from) return null;
  for (const [key, times] of from) into.set(key, (into.get(key) ?? 0) + times);
  return into;
}

function* count(ctx: Ctx, i: number, j: number, line: number): Generator<Frame, Solved, void> {
  const { v, s, t, sArr, tArr, asked, vars, stack } = ctx;
  const m = s.length;
  const n = t.length;
  const key = i * ctx.width + j;
  const base = j === n || i === m;
  const known = ctx.solved.get(key);
  if (known && !base) {
    if (known.cells) for (const [cell, times] of known.cells) add(ctx, cell, times);
    ctx.tally.calls += known.calls;
    vars.set('calls', big(ctx.tally.calls));
    if (live(ctx)) {
      point(ctx, i, j);
      asked?.pointer('call', i, j).mark(i, j, 'bad');
      vars.mark('calls', 'bad');
      yield v.frame(
        line,
        `${name(i, j)} again. Its answer (${known.value}) was worked out before, but plain recursion keeps no notes, so all ${big(known.calls)} calls below it run again.`,
      );
    }
    return known;
  }
  if (!base && (stack.length >= DEPTH_LIMIT || ctx.budget.left <= 0)) {
    const quiet = { value: ctx.value[key], calls: ctx.size[key], cells: null };
    ctx.tally.calls += quiet.calls;
    ctx.tally.skipped = true;
    vars.set('calls', big(ctx.tally.calls));
    ctx.solved.set(key, quiet);
    return quiet;
  }

  ctx.tally.calls++;
  add(ctx, key, 1);
  vars.set('calls', big(ctx.tally.calls));
  stack.push(name(i, j));
  if (j === n) {
    if (live(ctx)) {
      point(ctx, i, j);
      asked?.pointer('call', i, j).mark(i, j, 'found');
      yield v.frame(8, `${name(i, n)}: every letter of t has been matched, so the letters picked on the way here are one way to spell it. Return 1.`);
    }
    stack.pop();
    return { value: 1, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
  }
  if (i === m) {
    if (live(ctx)) {
      point(ctx, i, j);
      asked?.pointer('call', i, j).mark(i, j, 'muted');
      yield v.frame(11, `${name(m, j)}: s has run out, but ${quote(t.slice(j))} is still unspelled. Dead end: return 0.`);
    }
    stack.pop();
    return { value: 0, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
  }

  const a = s[i];
  const b = t[j];
  if (live(ctx)) {
    point(ctx, i, j);
    sArr.mark(i, 'active');
    tArr.mark(j, 'compare');
    asked?.pointer('call', i, j).mark(i, j, 'active');
    yield v.frame(
      13,
      ctx.told.enter
        ? `${name(i, j)}: first skip '${a}', ask ${name(i + 1, j)}.`
        : `${name(i, j)} counts the ways s from index ${i} spells t from index ${j}. Every way either skips s[${i}] = '${a}' or uses it for t[${j}] = '${b}'. First skip it: ask ${name(i + 1, j)}.`,
    );
    ctx.told.enter = true;
  }
  const skip = yield* count(ctx, i + 1, j, 13);
  let value = skip.value;
  let calls = 1 + skip.calls;
  let cells = merge(asked ? new Map([[key, 1]]) : null, skip.cells);
  if (a === b) {
    if (live(ctx)) {
      point(ctx, i, j);
      sArr.mark(i, 'found');
      tArr.mark(j, 'found');
      asked?.pointer('call', i, j).mark(i, j, 'active');
      vars.set('ways', skip.value).mark('ways', 'compare');
      yield v.frame(
        15,
        ctx.told.use
          ? `Back in ${name(i, j)}: ${skip.value} by skipping. '${a}' = '${b}', so also use it: ask ${name(i + 1, j + 1)}.`
          : `Back in ${name(i, j)}: ${skip.value} way${skip.value === 1 ? '' : 's'} skip this '${a}'. It equals t[${j}], so it can also be used: then the rest of s must spell the rest of t, ask ${name(i + 1, j + 1)}.`,
      );
      ctx.told.use = true;
    }
    const use = yield* count(ctx, i + 1, j + 1, 15);
    value = (value + use.value) | 0;
    calls += use.calls;
    cells = merge(cells, use.cells);
    if (live(ctx)) {
      point(ctx, i, j);
      asked?.pointer('call', i, j).mark(i, j, 'found');
      vars.set('ways', value).mark('ways', 'found');
      yield v.frame(17, `${name(i, j)} = ${skip.value} + ${use.value} = ${value}. Return it to the caller, and forget it.`);
    }
  } else if (live(ctx)) {
    point(ctx, i, j);
    sArr.mark(i, 'muted');
    tArr.mark(j, 'compare');
    asked?.pointer('call', i, j).mark(i, j, 'found');
    vars.set('ways', value).mark('ways', 'found');
    yield v.frame(17, `Back in ${name(i, j)}: '${a}' ≠ '${b}', so this letter can only be skipped. Return ${value}.`);
  }
  stack.pop();
  const result = { value, calls, cells };
  ctx.solved.set(key, result);
  return result;
}

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  const m = s.length;
  const n = t.length;
  const width = n + 1;
  const value = new Int32Array((m + 1) * width);
  const size = new Float64Array((m + 1) * width);
  for (let i = m; i >= 0; i--) {
    for (let j = n; j >= 0; j--) {
      const key = i * width + j;
      if (j === n || i === m) {
        value[key] = j === n ? 1 : 0;
        size[key] = 1;
        continue;
      }
      value[key] = value[key + width];
      size[key] = 1 + size[key + width];
      if (s[i] === t[j]) {
        value[key] = (value[key] + value[key + width + 1]) | 0;
        size[key] += size[key + width + 1];
      }
    }
  }
  const times = new Float64Array((m + 1) * width);
  times[0] = 1;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const k = times[i * width + j];
      if (k === 0) continue;
      times[(i + 1) * width + j] += k;
      if (s[i] === t[j]) times[(i + 1) * width + j + 1] += k;
    }
  }

  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const tArr = v.array('t', t.split(''), { style: 'chars' });
  const counts = new Array<number>((m + 1) * width).fill(0);
  const asked = (m + 1) * width <= GRID_LIMIT
    ? v.grid(
      'times count(i, j) ran  (row i: s from index i, column j: t from index j)',
      Array.from({ length: m + 1 }, () => new Array<string>(width).fill('')),
      { rowLabels: [...s.split(''), '∅'], colLabels: [...t.split(''), '∅'] },
    )
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v, s, t, width, sArr, tArr, asked, counts, vars, stack, solved: new Map(), value, size,
    tally: { calls: 0, skipped: false }, budget: { left: FRAME_BUDGET }, told: { enter: false, use: false },
  };
  vars.set('calls', 0);
  yield v.frame(
    3,
    `count(i, j) is the number of ways s[i..] spells t[j..]. The answer is ${name(0, 0)}: all of s spelling all of t.`,
  );

  const answer = yield* count(ctx, 0, 0, 3);
  let different = 0;
  for (let key = 0; key < times.length; key++) {
    if (times[key] === 0) continue;
    different++;
    if (ctx.tally.skipped && asked) {
      const i = Math.floor(key / width);
      const j = key % width;
      asked.set(i, j, times[key] < 1e9 ? times[key] : big(times[key])).keep(i, j, times[key] > 1 ? 'bad' : null);
    }
  }
  sArr.pointer('i', null);
  tArr.pointer('j', null);
  asked?.pointer('call', null);
  vars.set('calls', big(ctx.tally.calls)).mark('calls', 'active');
  yield v.frame(
    3,
    `${ctx.tally.skipped || ctx.budget.left < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer.value}, after ${big(ctx.tally.calls)} call${ctx.tally.calls === 1 ? '' : 's'} for only ${big(different)} different (i, j) pair${different === 1 ? '' : 's'}${asked && ctx.tally.calls > different ? '; red cells ran more than once' : ''}. On the first stress test, where t's 12 a's can come from 612 a's in s but only 2 ways survive, that is about 3.5·10²⁶ calls.`,
  );
  return answer.value;
};

export default trace;
