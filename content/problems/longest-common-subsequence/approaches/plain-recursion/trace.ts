import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;
const GRID_LIMIT = 400;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (x < 1e15) return String(x);
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

interface Solved {
  value: number;
  calls: number;
  cells: Map<number, number> | null;
}

interface Context {
  text1: string;
  text2: string;
  v: Viz;
  a: ReturnType<Viz['array']>;
  b: ReturnType<Viz['array']>;
  asked: ReturnType<Viz['grid']> | null;
  counts: number[][];
  vars: ReturnType<Viz['vars']>;
  stack: ReturnType<Viz['stack']>;
  solved: Map<number, Solved>;
  total: { calls: number };
}

const name = (i: number, j: number) => `lcs(${i}, ${j})`;

function add(ctx: Context, key: number, times: number) {
  const n = ctx.text2.length;
  const i = Math.floor(key / (n + 1));
  const j = key % (n + 1);
  ctx.counts[i][j] += times;
  ctx.asked?.set(i, j, ctx.counts[i][j]);
  if (ctx.counts[i][j] > 1) ctx.asked?.keep(i, j, 'bad');
}

function merge(into: Map<number, number> | null, from: Map<number, number> | null) {
  if (!into || !from) return;
  for (const [key, times] of from) into.set(key, (into.get(key) ?? 0) + times);
}

function point(ctx: Context, i: number, j: number) {
  ctx.a.pointer('i', i > 0 ? i - 1 : null);
  ctx.b.pointer('j', j > 0 ? j - 1 : null);
}

function* lcs(ctx: Context, i: number, j: number, line: number): Generator<Frame, Solved, void> {
  const { text1, text2, v, a, b, asked, vars, stack } = ctx;
  const key = i * (text2.length + 1) + j;
  const known = ctx.solved.get(key);
  if (known && i > 0 && j > 0) {
    if (known.cells) for (const [cell, times] of known.cells) add(ctx, cell, times);
    ctx.total.calls += known.calls;
    vars.set('calls', big(ctx.total.calls)).mark('calls', 'bad');
    asked?.mark(i, j, 'bad');
    point(ctx, i, j);
    yield v.frame(
      line,
      `${name(i, j)} again. Its answer (${known.value}) was worked out before, but nothing remembers it, so all ${big(known.calls)} calls of that subtree run again.`,
    );
    return known;
  }

  ctx.total.calls++;
  add(ctx, key, 1);
  vars.set('calls', big(ctx.total.calls));
  stack.push(name(i, j));
  point(ctx, i, j);
  if (i === 0 || j === 0) {
    asked?.mark(i, j, 'active');
    yield v.frame(8, `${name(i, j)}: ${i === 0 ? 'text1' : 'text2'} has no letters left, so nothing can be shared: 0.`);
    stack.pop();
    const base = { value: 0, calls: 1, cells: asked ? new Map([[key, 1]]) : null };
    ctx.solved.set(key, base);
    return base;
  }

  const x = text1[i - 1];
  const y = text2[j - 1];
  const cells = asked ? new Map<number, number>([[key, 1]]) : null;
  let calls = 1;
  let value: number;
  if (x === y) {
    a.mark(i - 1, 'found');
    b.mark(j - 1, 'found');
    asked?.mark(i, j, 'active');
    yield v.frame(11, `${name(i, j)}: both prefixes end in '${x}', so pair them and ask ${name(i - 1, j - 1)}.`);
    const inner = yield* lcs(ctx, i - 1, j - 1, 11);
    calls += inner.calls;
    merge(cells, inner.cells);
    value = inner.value + 1;
    point(ctx, i, j);
    a.mark(i - 1, 'found');
    b.mark(j - 1, 'found');
    asked?.mark(i, j, 'found');
    yield v.frame(11, `${name(i, j)} = ${inner.value} + 1 = ${value}. Return it.`);
  } else {
    a.mark(i - 1, 'active');
    b.mark(j - 1, 'active');
    asked?.mark(i, j, 'active');
    yield v.frame(13, `${name(i, j)}: '${x}' ≠ '${y}', so one of them is left out. First try dropping '${x}': ask ${name(i - 1, j)}.`);
    const dropX = yield* lcs(ctx, i - 1, j, 13);
    point(ctx, i, j);
    a.mark(i - 1, 'active');
    b.mark(j - 1, 'active');
    asked?.mark(i, j, 'active');
    yield v.frame(13, `Back in ${name(i, j)}: dropping '${x}' gives ${dropX.value}. Now try dropping '${y}': ask ${name(i, j - 1)}.`);
    const dropY = yield* lcs(ctx, i, j - 1, 13);
    calls += dropX.calls + dropY.calls;
    merge(cells, dropX.cells);
    merge(cells, dropY.cells);
    value = Math.max(dropX.value, dropY.value);
    point(ctx, i, j);
    asked?.mark(i, j, 'found');
    yield v.frame(13, `${name(i, j)} = max(${dropX.value}, ${dropY.value}) = ${value}. Return it.`);
  }
  stack.pop();
  const result = { value, calls, cells };
  ctx.solved.set(key, result);
  return result;
}

function* run({ text1, text2 }: { text1: string; text2: string }, v: Viz): Generator<Frame, number, void> {
  const m = text1.length;
  const n = text2.length;
  const a = v.array('text1', text1.split(''), { style: 'chars' });
  const b = v.array('text2', text2.split(''), { style: 'chars' });
  const counts = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  const asked = (m + 1) * (n + 1) <= GRID_LIMIT
    ? v.grid('times lcs(i, j) ran  (row i = first i letters of text1, column j = first j of text2)', counts, {
      rowLabels: ['∅', ...text1.split('')],
      colLabels: ['∅', ...text2.split('')],
    })
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Context = { text1, text2, v, a, b, asked, counts, vars, stack, solved: new Map(), total: { calls: 0 } };
  vars.set('calls', 0);
  yield v.frame(
    3,
    `lcs(i, j) compares the first i letters of text1 with the first j of text2 by looking at their last letters. Start with both whole strings: ${name(m, n)}.`,
  );

  const answer = yield* lcs(ctx, m, n, 3);
  a.pointer('i', null);
  b.pointer('j', null);
  vars.mark('calls', 'active');
  yield v.frame(
    3,
    `The answer is ${answer.value}, after ${big(ctx.total.calls)} calls, yet there are at most ${(m + 1) * (n + 1)} different (i, j) pairs. Red cells ran more than once. Two 1000-letter strings with no letter in common need about 4·10⁵⁹⁹ calls.`,
  );
  return answer.value;
}

const trace: TraceFn<{ text1: string; text2: string }> = (input, v) => capped(run(input, v));

export default trace;
