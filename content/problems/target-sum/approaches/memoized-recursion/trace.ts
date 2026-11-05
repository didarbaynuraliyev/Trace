import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const GRID_LIMIT = 1200;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const sup = (k: number) => String(k).split('').map((d) => SUPERSCRIPT[Number(d)]).join('');

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${sup(exponent)}`;
}

const plural = (x: number, word: string) => `${big(x)} ${word}${x === 1 ? '' : 's'}`;
const signed = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');

interface Ctx {
  v: Viz;
  nums: number[];
  target: number;
  total: number;
  arr: ArrayHandle;
  grid: GridHandle | null;
  memo: number[][];
  vars: VarsHandle;
  stack: SeqHandle;
  tally: { calls: number; hits: number; depth: number; skipped: boolean };
  budget: { left: number };
  told: { enter: boolean; hit: boolean };
}

const name = (i: number, sum: number) => `count(${i}, ${sum})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function store(ctx: Ctx, i: number, sum: number, ways: number) {
  ctx.memo[i][sum + ctx.total] = ways;
  ctx.grid?.set(i, sum + ctx.total, ways).keep(i, sum + ctx.total, 'done');
}

function finish(ctx: Ctx, top: number, topSum: number): number {
  const { nums, target, total, memo, tally } = ctx;
  const n = nums.length;
  const base = ctx.stack.length;
  const frames: { i: number; sum: number; stage: number; ways: number }[] = [];
  let ret = 0;
  tally.skipped = true;
  const call = (i: number, sum: number): boolean => {
    tally.calls++;
    tally.depth = Math.max(tally.depth, base + frames.length + 1);
    if (i === n) {
      ret = sum === target ? 1 : 0;
      return false;
    }
    if (memo[i][sum + total] !== -1) {
      tally.hits++;
      ret = memo[i][sum + total];
      return false;
    }
    frames.push({ i, sum, stage: 0, ways: 0 });
    return true;
  };
  if (!call(top, topSum)) return ret;
  let returning = false;
  while (frames.length > 0) {
    const f = frames[frames.length - 1];
    if (returning) {
      f.ways = (f.ways + ret) | 0;
      returning = false;
    }
    if (f.stage === 0) {
      f.stage = 1;
      if (!call(f.i + 1, f.sum + nums[f.i])) returning = true;
      continue;
    }
    if (f.stage === 1) {
      f.stage = 2;
      if (!call(f.i + 1, f.sum - nums[f.i])) returning = true;
      continue;
    }
    store(ctx, f.i, f.sum, f.ways);
    ret = f.ways;
    frames.pop();
    returning = true;
  }
  return ret;
}

function* count(ctx: Ctx, i: number, sum: number): Generator<Frame, number, void> {
  const { v, nums, target, total, arr, grid, memo, vars, stack } = ctx;
  const n = nums.length;
  if (stack.length >= DEPTH_LIMIT || ctx.budget.left <= 0) return finish(ctx, i, sum);

  ctx.tally.calls++;
  vars.set('calls', ctx.tally.calls);
  stack.push(name(i, sum));
  ctx.tally.depth = Math.max(ctx.tally.depth, stack.length);
  if (i === n) {
    const hit = sum === target ? 1 : 0;
    if (live(ctx)) {
      arr.pointer('i', null);
      yield v.frame(
        16,
        hit
          ? `${name(n, sum)}: every number has a sign and the result is ${signed(sum)}, the target. Return 1.`
          : `${name(n, sum)}: every number has a sign and the result is ${signed(sum)}, not ${signed(target)}. Return 0.`,
      );
    }
    stack.pop();
    return hit;
  }
  const col = sum + total;
  if (memo[i][col] !== -1) {
    ctx.tally.hits++;
    vars.set('memo hits', ctx.tally.hits);
    if (live(ctx)) {
      arr.pointer('i', i);
      grid?.pointer('call', i, col).mark(i, col, 'found');
      vars.mark('memo hits', 'found');
      yield v.frame(
        19,
        ctx.told.hit
          ? `${name(i, sum)} is already in the memo: ${memo[i][col]}.`
          : `${name(i, sum)} again: a different sign pattern of the first ${i} number${i === 1 ? '' : 's'} also reached ${signed(sum)}. What follows doesn't depend on how it got there, so memo[${i}][${sum} + ${total}] = ${memo[i][col]} is the answer. Return it at once.`,
      );
      ctx.told.hit = true;
    }
    stack.pop();
    return memo[i][col];
  }

  const num = nums[i];
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    grid?.pointer('call', i, col).mark(i, col, 'active');
    yield v.frame(
      21,
      ctx.told.enter
        ? `${name(i, sum)} is new. First +${num}: ask ${name(i + 1, sum + num)}.`
        : `memo[${i}][${sum} + ${total}] is −1, so ${name(i, sum)} is new. Try +${num} first: ask ${name(i + 1, sum + num)}.`,
    );
    ctx.told.enter = true;
  }
  const plus = yield* count(ctx, i + 1, sum + num);
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    grid?.pointer('call', i, col).mark(i, col, 'active');
    vars.set('plus', plus).set('minus', '').mark('plus', 'compare');
    yield v.frame(22, `Back in ${name(i, sum)}: plus = ${plus}. Now −${num}: ask ${name(i + 1, sum - num)}.`);
  }
  const minus = yield* count(ctx, i + 1, sum - num);
  const ways = (plus + minus) | 0;
  store(ctx, i, sum, ways);
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    grid?.pointer('call', i, col).mark(i, col, 'active');
    vars.set('plus', plus).set('minus', minus).mark('plus', 'compare').mark('minus', 'compare');
    yield v.frame(23, `memo[${i}][${sum} + ${total}] = ${plus} + ${minus} = ${ways}. Written down, so every later ${name(i, sum)} is a single lookup.`);
  }
  stack.pop();
  return ways;
}

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  let total = 0;
  for (const num of nums) total += num;
  const width = 2 * total + 1;
  const memo = Array.from({ length: n }, () => new Array<number>(width).fill(-1));
  const grid = n * width <= GRID_LIMIT
    ? v.grid('memo[i][sum + total]  (blank = −1, not solved yet)', memo.map((row) => row.map(() => '')), {
      rowLabels: nums.map((num, i) => `i=${i} (±${num})`),
      colLabels: Array.from({ length: width }, (_, col) => String(col - total)),
    })
    : null;
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v, nums, target, total, arr, grid, memo, vars, stack,
    tally: { calls: 0, hits: 0, depth: 0, skipped: false }, budget: { left: FRAME_BUDGET }, told: { enter: false, hit: false },
  };
  vars.set('total', total).set('calls', 0).set('memo hits', 0);
  yield v.frame(
    9,
    `total = ${total}, so every running sum lies between −${total} and ${total}. The memo has one row per index and one column per running sum, shifted by ${total} so negative sums fit: ${plural(n * width, 'slot')}, all −1 for "not solved yet".`,
  );

  const answer = yield* count(ctx, 0, 0);
  let filled = 0;
  for (const row of memo) for (const slot of row) if (slot !== -1) filled++;
  arr.pointer('i', null);
  grid?.pointer('call', null);
  vars.set('calls', ctx.tally.calls).set('memo hits', ctx.tally.hits).mark('calls', 'active');
  yield v.frame(
    11,
    `${ctx.tally.skipped || ctx.budget.left < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after ${plural(ctx.tally.calls, 'call')} (${plural(ctx.tally.hits, 'memo hit')}) instead of the 2${sup(n + 1)} − 1 = ${big(2 ** (n + 1) - 1)} of plain recursion: each (i, sum) pair was solved at most once. But the memo still reserves ${plural(n * width, 'slot')} for every sum from −${total} to ${total}, and only ${big(filled)} of them were ever filled.`,
  );
  return answer;
};

export default trace;
