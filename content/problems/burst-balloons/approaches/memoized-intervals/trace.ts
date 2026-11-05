import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const DEPTH_LIMIT = 1000;

interface Ctx {
  v: Viz;
  vals: number[];
  arr: ArrayHandle;
  grid: GridHandle;
  vars: VarsHandle;
  stack: SeqHandle;
  memo: number[][];
  total: { calls: number; hits: number; depth: number };
  budget: { left: number };
  explainedHit: boolean;
}

const name = (l: number, r: number) => `solve(${l}, ${r})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function store(ctx: Ctx, l: number, r: number, best: number) {
  ctx.memo[l][r] = best;
  ctx.grid.set(l - 1, r - 1, best).keep(l - 1, r - 1, 'done');
}

function quiet(ctx: Ctx, l: number, r: number, depth: number): number {
  const { vals, memo, total } = ctx;
  total.calls++;
  total.depth = Math.max(total.depth, depth);
  if (l > r) return 0;
  if (memo[l][r] !== -1) {
    total.hits++;
    return memo[l][r];
  }
  let best = 0;
  for (let last = l; last <= r; last++) {
    const coins = vals[l - 1] * vals[last] * vals[r + 1] + quiet(ctx, l, last - 1, depth + 1) + quiet(ctx, last + 1, r, depth + 1);
    best = Math.max(best, coins);
  }
  store(ctx, l, r, best);
  return best;
}

function* solve(ctx: Ctx, l: number, r: number): Generator<Frame, number, void> {
  const { v, vals, arr, grid, vars, stack, memo, total } = ctx;
  if (stack.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) return quiet(ctx, l, r, stack.length + 1);
  total.calls++;
  total.depth = Math.max(total.depth, stack.length + 1);
  vars.set('calls', total.calls);
  if (l > r) return 0;
  if (memo[l][r] !== -1) {
    total.hits++;
    if (live(ctx)) {
      grid.mark(l - 1, r - 1, 'found');
      arr.range(l, r);
      vars.set('memo hits', total.hits).mark('memo hits', 'found');
      const why = !ctx.explainedHit ? ' Without the memo this whole range would be solved again, with all of its own subranges.' : '';
      ctx.explainedHit = true;
      yield v.frame(22, `${name(l, r)} was already worked out: memo[${l}][${r}] = ${memo[l][r]}. Return it at once.${why}`);
    }
    return memo[l][r];
  }

  stack.push(name(l, r));
  if (live(ctx)) {
    arr.range(l, r).pointer('last', null).mark([l - 1, r + 1], 'compare');
    grid.mark(l - 1, r - 1, 'active');
    yield v.frame(
      24,
      l === r
        ? `memo[${l}][${r}] is still −1, so work out ${name(l, r)}: balloon ${l} is alone in its range, so it bursts last, between the walls ${vals[l - 1]} and ${vals[r + 1]}.`
        : `memo[${l}][${r}] is still −1, so work out ${name(l, r)}: try each balloon in ${l}..${r} as the last one to burst, between the walls ${vals[l - 1]} and ${vals[r + 1]}.`,
    );
  }

  let best = 0;
  for (let last = l; last <= r; last++) {
    const outside = vals[l - 1] * vals[last] * vals[r + 1];
    const lhs = yield* solve(ctx, l, last - 1);
    const rhs = yield* solve(ctx, last + 1, r);
    const coins = outside + lhs + rhs;
    const before = best;
    best = Math.max(best, coins);
    if (live(ctx)) {
      arr.range(l, r).pointer('last', last).mark(last, 'active').mark([l - 1, r + 1], 'compare');
      grid.mark(l - 1, r - 1, 'active');
      if (last > l) grid.mark(l - 1, last - 2, 'compare');
      if (last < r) grid.mark(last, r - 1, 'compare');
      vars.set('best', best).mark('best', best > before ? 'found' : 'compare');
      const leftPart = last > l ? `${name(l, last - 1)} = ${lhs}` : 'an empty left part (0)';
      const rightPart = last < r ? `${name(last + 1, r)} = ${rhs}` : 'an empty right part (0)';
      yield v.frame(
        28,
        `${vals[last]} (#${last}) last: ${vals[l - 1]}·${vals[last]}·${vals[r + 1]} = ${outside}, plus ${leftPart}, plus ${rightPart}: ${coins}. best = max(${before}, ${coins}) = ${best}.`,
      );
    }
  }

  store(ctx, l, r, best);
  if (live(ctx)) {
    arr.range(l, r).pointer('last', null);
    grid.mark(l - 1, r - 1, 'active');
    yield v.frame(30, `memo[${l}][${r}] = ${best}. Written down, so every later ${name(l, r)} is a single lookup.`);
  }
  stack.pop();
  return best;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const vals = [1, ...nums, 1];
  const arr = v.array('vals  (nums with a wall of 1 on each side)', vals);
  const vars = v.vars();
  const labels = Array.from({ length: n }, (_, i) => String(i + 1));
  const grid = v.grid(
    'memo[left][right]  (blank = −1, not worked out yet)',
    Array.from({ length: n }, () => new Array<string | number>(n).fill('')),
    { rowLabels: labels, colLabels: labels },
  );
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < r; c++) grid.keep(r, c, 'muted');
  }
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v,
    vals,
    arr,
    grid,
    vars,
    stack,
    memo: Array.from({ length: n + 2 }, () => new Array<number>(n + 2).fill(-1)),
    total: { calls: 0, hits: 0, depth: 0 },
    budget: { left: frameBudget(4 * n * n) },
    explainedHit: false,
  };
  vars.set('calls', 0).set('memo hits', 0);
  arr.mark([0, n + 1], 'active');
  yield v.frame(
    12,
    'Same walls and the same "which balloon bursts last" recurrence as the table, but top-down. The memo starts at −1, not 0: a range whose balloons all show 0 really is worth 0 coins, so 0 can\'t mean "not worked out yet".',
  );

  const answer = yield* solve(ctx, 1, n);
  const skipped = ctx.budget.left <= 0;
  arr.range(null).pointer('last', null);
  grid.keep(0, n - 1, 'found');
  vars.set('calls', ctx.total.calls).set('memo hits', ctx.total.hits).set('best', answer).mark('calls', 'active');
  const plain = 3 ** n;
  yield v.frame(
    14,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is memo[1][${n}] = ${answer}, after ${ctx.total.calls.toLocaleString('en-US')} calls, ${ctx.total.hits.toLocaleString('en-US')} of them memo hits; without the memo it would be 3${n <= 9 ? '⁰¹²³⁴⁵⁶⁷⁸⁹'[n] : `^${n}`} = ${plain < 1e9 ? plain.toLocaleString('en-US') : plain.toExponential(1)}. The calls nested ${ctx.total.depth} deep. The table does the same O(n³) work with plain loops.`,
  );
  return answer;
};

export default trace;
