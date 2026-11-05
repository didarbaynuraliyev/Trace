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
  coins: number[];
  coinRow: ArrayHandle;
  grid: GridHandle | null;
  memo: number[][];
  vars: VarsHandle;
  stack: SeqHandle;
  total: { calls: number; hits: number; depth: number; skipped: boolean };
  budget: { left: number };
  told: { hit: boolean };
}

const name = (i: number, left: number) => `count(${i}, ${left})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function store(ctx: Ctx, i: number, left: number, ways: number) {
  ctx.memo[i][left] = ways;
  ctx.grid?.set(i, left, ways).keep(i, left, 'done');
}

function finish(ctx: Ctx, top: number, topLeft: number): number {
  const { coins, memo, total } = ctx;
  const n = coins.length;
  const base = ctx.stack.length;
  const frames: { i: number; left: number; stage: number; ways: number }[] = [];
  let ret = 0;
  total.skipped = true;
  const call = (i: number, left: number): boolean => {
    total.calls++;
    total.depth = Math.max(total.depth, base + frames.length + 1);
    if (left === 0) {
      ret = 1;
      return false;
    }
    if (i === n) {
      ret = 0;
      return false;
    }
    if (memo[i][left] !== -1) {
      total.hits++;
      ret = memo[i][left];
      return false;
    }
    frames.push({ i, left, stage: 0, ways: 0 });
    return true;
  };
  if (!call(top, topLeft)) return ret;
  let returning = false;
  while (frames.length > 0) {
    const f = frames[frames.length - 1];
    if (returning) {
      f.ways = (f.ways + ret) | 0;
      returning = false;
    }
    if (f.stage === 0) {
      f.stage = 1;
      if (!call(f.i + 1, f.left)) returning = true;
      continue;
    }
    if (f.stage === 1) {
      f.stage = 2;
      if (coins[f.i] <= f.left) {
        if (!call(f.i, f.left - coins[f.i])) returning = true;
        continue;
      }
    }
    store(ctx, f.i, f.left, f.ways);
    ret = f.ways;
    frames.pop();
    returning = true;
  }
  return ret;
}

function* count(ctx: Ctx, i: number, left: number): Generator<Frame, number, void> {
  const { v, coins, coinRow, grid, memo, vars, stack } = ctx;
  const n = coins.length;
  if (stack.length >= DEPTH_LIMIT || ctx.budget.left <= 0) return finish(ctx, i, left);

  ctx.total.calls++;
  vars.set('calls', ctx.total.calls);
  stack.push(name(i, left));
  ctx.total.depth = Math.max(ctx.total.depth, stack.length);
  if (left === 0) {
    if (live(ctx)) {
      coinRow.pointer('i', i < n ? i : null);
      yield v.frame(12, `${name(i, 0)}: nothing is left to pay, so this is one finished combination. Return 1; base cases are never stored.`);
    }
    stack.pop();
    return 1;
  }
  if (i === n) {
    if (live(ctx)) {
      coinRow.pointer('i', null);
      yield v.frame(15, `${name(i, left)}: ${left} is still unpaid, but no coin values are left. Return 0.`);
    }
    stack.pop();
    return 0;
  }
  if (memo[i][left] !== -1) {
    ctx.total.hits++;
    vars.set('memo hits', ctx.total.hits);
    if (live(ctx)) {
      coinRow.pointer('i', i);
      grid?.pointer('call', i, left).mark(i, left, 'found');
      vars.mark('memo hits', 'found');
      yield v.frame(
        18,
        ctx.told.hit
          ? `${name(i, left)} is already in the memo: ${memo[i][left]}.`
          : `${name(i, left)} was solved before along another path: memo[${i}][${left}] = ${memo[i][left]}. Return it at once; plain recursion would redo that whole subtree here.`,
      );
      ctx.told.hit = true;
    }
    stack.pop();
    return memo[i][left];
  }

  const coin = coins[i];
  if (live(ctx)) {
    coinRow.pointer('i', i).mark(i, 'active');
    grid?.pointer('call', i, left).mark(i, left, 'active');
    yield v.frame(
      20,
      `memo[${i}][${left}] is −1, so ${name(i, left)} is new. First option: no more ${coin}s, ask ${name(i + 1, left)}.`,
    );
  }
  const skip = yield* count(ctx, i + 1, left);
  let ways = skip;
  let use = 0;
  if (coin <= left) {
    if (live(ctx)) {
      coinRow.pointer('i', i).mark(i, 'active');
      grid?.pointer('call', i, left).mark(i, left, 'active');
      vars.set('ways', skip).mark('ways', 'compare');
      yield v.frame(22, `Back in ${name(i, left)}: ${skip} without another ${coin}. Second option: pay one more ${coin}, ask ${name(i, left - coin)}.`);
    }
    use = yield* count(ctx, i, left - coin);
    ways = (ways + use) | 0;
  }
  store(ctx, i, left, ways);
  if (live(ctx)) {
    coinRow.pointer('i', i).mark(i, 'active');
    grid?.pointer('call', i, left).mark(i, left, 'active');
    vars.set('ways', ways).mark('ways', 'found');
    yield v.frame(
      24,
      coin <= left
        ? `memo[${i}][${left}] = ${skip} + ${use} = ${ways}. Written down, so every later ${name(i, left)} is a single lookup.`
        : `A ${coin} is more than ${left}, so only the first option counts: memo[${i}][${left}] = ${ways}. Written down for later.`,
    );
  }
  stack.pop();
  return ways;
}

function plainCalls(coins: number[], amount: number): number {
  const n = coins.length;
  let next = new Float64Array(amount + 1).fill(1);
  for (let i = n - 1; i >= 0; i--) {
    const row = new Float64Array(amount + 1);
    row[0] = 1;
    for (let left = 1; left <= amount; left++) {
      row[left] = 1 + next[left] + (coins[i] <= left ? row[left - coins[i]] : 0);
    }
    next = row;
  }
  return next[amount];
}

const trace: TraceFn<{ amount: number; coins: number[] }> = function* ({ amount, coins }, v) {
  const n = coins.length;
  const coinRow = v.array('coins', coins);
  const memo = Array.from({ length: n }, () => new Array<number>(amount + 1).fill(-1));
  const grid = n * (amount + 1) <= GRID_LIMIT
    ? v.grid('memo[i][left]  (blank = −1, not solved yet)', memo.map((row) => row.map(() => '')), {
      rowLabels: coins.map((coin, i) => `i=${i} (${coin})`),
      colLabels: Array.from({ length: amount + 1 }, (_, left) => String(left)),
    })
    : null;
  if (grid) for (let i = 0; i < n; i++) grid.keep(i, 0, 'muted');
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v, coins, coinRow, grid, memo, vars, stack,
    total: { calls: 0, hits: 0, depth: 0, skipped: false }, budget: { left: FRAME_BUDGET }, told: { hit: false },
  };
  vars.set('calls', 0).set('memo hits', 0);
  yield v.frame(
    5,
    `The same recursion, count(i, left) = count(i + 1, left) + count(i, left − coins[i]), plus a memo with one slot per (i, left) pair, all −1 at first. Every reachable count is at least 0, so −1 safely means "not solved yet".${grid ? ' Column 0 (faded) is the base case and is never stored.' : ''}`,
  );

  const answer = yield* count(ctx, 0, amount);
  coinRow.pointer('i', null);
  grid?.pointer('call', null);
  if (grid && amount > 0 && n > 0) grid.mark(0, amount, 'found');
  vars.set('calls', ctx.total.calls).set('memo hits', ctx.total.hits).mark('calls', 'active');
  yield v.frame(
    7,
    `${ctx.total.skipped || ctx.budget.left < 0 ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after ${plural(ctx.total.calls, 'call')}: each (i, left) pair was solved at most once. Plain recursion needs ${plural(plainCalls(coins, amount), 'call')} here. The memo has ${plural(n * (amount + 1), 'slot')} and the calls went ${ctx.total.depth} deep; with a coin of 1 and amount 5000 that is 5001 nested calls.`,
  );
  return answer;
};

export default trace;
