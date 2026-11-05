import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const GRID_LIMIT = 1200;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

const plural = (x: number, word: string) => `${big(x)} ${word}${x === 1 ? '' : 's'}`;

interface Ctx {
  v: Viz;
  s: string;
  t: string;
  sArr: ArrayHandle;
  tArr: ArrayHandle;
  grid: GridHandle | null;
  memo: number[][];
  vars: VarsHandle;
  stack: SeqHandle;
  tally: { calls: number; hits: number; depth: number; skipped: boolean };
  budget: { left: number };
  told: { enter: boolean; hit: boolean };
}

const name = (i: number, j: number) => `count(${i}, ${j})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function point(ctx: Ctx, i: number, j: number) {
  ctx.sArr.pointer('i', i < ctx.s.length ? i : null);
  ctx.tArr.pointer('j', j < ctx.t.length ? j : null);
}

function store(ctx: Ctx, i: number, j: number, ways: number) {
  ctx.memo[i][j] = ways;
  ctx.grid?.set(i, j, ways).keep(i, j, 'done');
}

function finish(ctx: Ctx, top: number, topJ: number): number {
  const { s, t, memo, tally } = ctx;
  const m = s.length;
  const n = t.length;
  const base = ctx.stack.length;
  const frames: { i: number; j: number; stage: number; ways: number }[] = [];
  let ret = 0;
  tally.skipped = true;
  const call = (i: number, j: number): boolean => {
    tally.calls++;
    tally.depth = Math.max(tally.depth, base + frames.length + 1);
    if (j === n) {
      ret = 1;
      return false;
    }
    if (i === m) {
      ret = 0;
      return false;
    }
    if (memo[i][j] !== -1) {
      tally.hits++;
      ret = memo[i][j];
      return false;
    }
    frames.push({ i, j, stage: 0, ways: 0 });
    return true;
  };
  if (!call(top, topJ)) return ret;
  let returning = false;
  while (frames.length > 0) {
    const f = frames[frames.length - 1];
    if (returning) {
      f.ways = (f.ways + ret) | 0;
      returning = false;
    }
    if (f.stage === 0) {
      f.stage = 1;
      if (!call(f.i + 1, f.j)) returning = true;
      continue;
    }
    if (f.stage === 1) {
      f.stage = 2;
      if (s[f.i] === t[f.j]) {
        if (!call(f.i + 1, f.j + 1)) returning = true;
        continue;
      }
    }
    store(ctx, f.i, f.j, f.ways);
    ret = f.ways;
    frames.pop();
    returning = true;
  }
  return ret;
}

function* count(ctx: Ctx, i: number, j: number): Generator<Frame, number, void> {
  const { v, s, t, sArr, tArr, grid, memo, vars, stack } = ctx;
  const m = s.length;
  const n = t.length;
  if (stack.length >= DEPTH_LIMIT || ctx.budget.left <= 0) return finish(ctx, i, j);

  ctx.tally.calls++;
  vars.set('calls', ctx.tally.calls);
  stack.push(name(i, j));
  ctx.tally.depth = Math.max(ctx.tally.depth, stack.length);
  if (j === n) {
    if (live(ctx)) {
      point(ctx, i, j);
      yield v.frame(12, `${name(i, n)}: all of t is spelled, so this is one way. Return 1; base cases are never stored.`);
    }
    stack.pop();
    return 1;
  }
  if (i === m) {
    if (live(ctx)) {
      point(ctx, i, j);
      yield v.frame(15, `${name(m, j)}: s has run out with ${n - j} letter${n - j === 1 ? '' : 's'} of t still to spell. Return 0.`);
    }
    stack.pop();
    return 0;
  }
  if (memo[i][j] !== -1) {
    ctx.tally.hits++;
    vars.set('memo hits', ctx.tally.hits);
    if (live(ctx)) {
      point(ctx, i, j);
      grid?.pointer('call', i, j).mark(i, j, 'found');
      vars.mark('memo hits', 'found');
      yield v.frame(
        18,
        ctx.told.hit
          ? `${name(i, j)} is already in the memo: ${memo[i][j]}.`
          : `${name(i, j)} was solved before along another path: memo[${i}][${j}] = ${memo[i][j]}. Return it at once; plain recursion would redo that whole subtree here.`,
      );
      ctx.told.hit = true;
    }
    stack.pop();
    return memo[i][j];
  }

  const a = s[i];
  const b = t[j];
  if (live(ctx)) {
    point(ctx, i, j);
    sArr.mark(i, 'active');
    tArr.mark(j, 'compare');
    grid?.pointer('call', i, j).mark(i, j, 'active');
    yield v.frame(
      20,
      ctx.told.enter
        ? `${name(i, j)} is new. First skip '${a}': ask ${name(i + 1, j)}.`
        : `memo[${i}][${j}] is −1, so ${name(i, j)} is new. First skip s[${i}] = '${a}': ask ${name(i + 1, j)}.`,
    );
    ctx.told.enter = true;
  }
  const skip = yield* count(ctx, i + 1, j);
  let ways = skip;
  let use = 0;
  if (a === b) {
    if (live(ctx)) {
      point(ctx, i, j);
      sArr.mark(i, 'found');
      tArr.mark(j, 'found');
      grid?.pointer('call', i, j).mark(i, j, 'active');
      vars.set('ways', skip).mark('ways', 'compare');
      yield v.frame(22, `Back in ${name(i, j)}: ${skip} by skipping. '${a}' = '${b}', so also use it: ask ${name(i + 1, j + 1)}.`);
    }
    use = yield* count(ctx, i + 1, j + 1);
    ways = (ways + use) | 0;
  }
  store(ctx, i, j, ways);
  if (live(ctx)) {
    point(ctx, i, j);
    sArr.mark(i, a === b ? 'found' : 'muted');
    grid?.pointer('call', i, j).mark(i, j, 'active');
    vars.set('ways', ways).mark('ways', 'found');
    yield v.frame(
      24,
      a === b
        ? `memo[${i}][${j}] = ${skip} + ${use} = ${ways}. Written down, so every later ${name(i, j)} is a single lookup.`
        : `'${a}' ≠ '${b}', so it can only be skipped: memo[${i}][${j}] = ${ways}. Written down for later.`,
    );
  }
  stack.pop();
  return ways;
}

function plainCalls(s: string, t: string): number {
  const m = s.length;
  const n = t.length;
  let below = new Float64Array(n + 1).fill(1);
  for (let i = m - 1; i >= 0; i--) {
    const row = new Float64Array(n + 1);
    row[n] = 1;
    for (let j = n - 1; j >= 0; j--) row[j] = 1 + below[j] + (s[i] === t[j] ? below[j + 1] : 0);
    below = row;
  }
  return below[0];
}

const trace: TraceFn<{ s: string; t: string }> = function* ({ s, t }, v) {
  const m = s.length;
  const n = t.length;
  const sArr = v.array('s', s.split(''), { style: 'chars' });
  const tArr = v.array('t', t.split(''), { style: 'chars' });
  const memo = Array.from({ length: m }, () => new Array<number>(n).fill(-1));
  const grid = m * n <= GRID_LIMIT
    ? v.grid('memo[i][j]  (ways s[i..] spells t[j..]; blank = −1, not solved yet)', memo.map((row) => row.map(() => '')), {
      rowLabels: s.split(''),
      colLabels: t.split(''),
    })
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v, s, t, sArr, tArr, grid, memo, vars, stack,
    tally: { calls: 0, hits: 0, depth: 0, skipped: false }, budget: { left: FRAME_BUDGET }, told: { enter: false, hit: false },
  };
  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    5,
    `The same recursion: count(i, j) = count(i + 1, j), plus count(i + 1, j + 1) when s[i] = t[j]. The memo has one slot per (i, j) pair, ${plural(m * n, 'slot')}, all −1 for "not solved yet"; every real count is at least 0.`,
  );

  const answer = yield* count(ctx, 0, 0);
  sArr.pointer('i', null);
  tArr.pointer('j', null);
  grid?.pointer('call', null);
  if (grid && answer > 0) grid.mark(0, 0, 'found');
  vars.set('calls', ctx.tally.calls).set('memo hits', ctx.tally.hits).mark('calls', 'active');
  yield v.frame(
    7,
    `${ctx.tally.skipped || ctx.budget.left < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after ${plural(ctx.tally.calls, 'call')}: each (i, j) pair was solved at most once. Plain recursion needs ${plural(plainCalls(s, t), 'call')} here. The memo has ${plural(m * n, 'slot')}, and the calls went ${ctx.tally.depth} deep: the first descent skips every letter of s, so it always reaches m + 1 = ${m + 1} calls, 1001 for a 1000-letter s.`,
  );
  return answer;
};

export default trace;
