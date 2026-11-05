import type { ArrayHandle, Frame, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
const DEPTH_LIMIT = 1000;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function big(x: number): string {
  if (!Number.isFinite(x)) return 'more than 10³⁰⁸';
  if (x < 1e9) return Math.round(x).toLocaleString('en-US');
  const exponent = Math.floor(Math.log10(x));
  const mantissa = (x / 10 ** exponent).toFixed(1);
  return `about ${mantissa}·10${String(exponent).split('').map((d) => SUPERSCRIPT[Number(d)]).join('')}`;
}

interface Table {
  good: boolean[];
  prevGood: number[];
  calls: number[];
  sum: (lo: number, hi: number) => number;
}

function precompute(nums: number[]): Table {
  const n = nums.length;
  const good = new Array<boolean>(n).fill(false);
  good[n - 1] = true;
  let leftmost = n - 1;
  for (let i = n - 2; i >= 0; i--) {
    if (i + nums[i] >= leftmost) {
      good[i] = true;
      leftmost = i;
    }
  }
  const prevGood = new Array<number>(n);
  let lastGood = -1;
  for (let p = 0; p < n; p++) {
    if (good[p]) lastGood = p;
    prevGood[p] = lastGood;
  }
  let size = 1;
  while (size < n) size *= 2;
  const tree = new Array<number>(2 * size).fill(0);
  const setAt = (p: number, value: number) => {
    let k = p + size;
    tree[k] = value;
    for (k >>= 1; k >= 1; k >>= 1) tree[k] = tree[2 * k] + tree[2 * k + 1];
  };
  const sum = (lo: number, hi: number) => {
    let total = 0;
    let a = lo + size;
    let b = hi + size + 1;
    while (a < b) {
      if (a & 1) total += tree[a++];
      if (b & 1) total += tree[--b];
      a >>= 1;
      b >>= 1;
    }
    return total;
  };
  const calls = new Array<number>(n).fill(1);
  const table: Table = { good, prevGood, calls, sum };
  setAt(n - 1, 1);
  for (let i = n - 2; i >= 0; i--) {
    calls[i] = 1 + rest(table, nums, i, nums[i]).calls;
    setAt(i, calls[i]);
  }
  return table;
}

function rest(table: Table, nums: number[], i: number, fromStep: number): { value: boolean; calls: number } {
  const n = nums.length;
  const hi = i + fromStep;
  if (fromStep < 1) return { value: false, calls: 0 };
  if (hi >= n - 1) return { value: true, calls: 1 };
  const g = table.prevGood[hi];
  if (g > i) return { value: true, calls: table.sum(g, hi) };
  return { value: false, calls: table.sum(i + 1, hi) };
}

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  vars: VarsHandle;
  stack: SeqHandle;
  table: Table;
  solved: Set<number>;
  total: { calls: number; repeated: number };
  budget: { left: number };
}

const name = (i: number) => `canReach(${i})`;

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function callsFrom(ctx: Ctx, i: number): number {
  return i >= ctx.nums.length - 1 ? 1 : ctx.table.calls[i];
}

function goodAt(ctx: Ctx, i: number): boolean {
  return i >= ctx.nums.length - 1 || ctx.table.good[i];
}

function* canReach(ctx: Ctx, i: number): Generator<Frame, boolean, void> {
  const { v, nums, arr, vars, stack, total } = ctx;
  const n = nums.length;
  const last = n - 1;
  if (stack.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) {
    total.calls += callsFrom(ctx, i);
    return goodAt(ctx, i);
  }
  if (ctx.solved.has(i)) {
    const size = callsFrom(ctx, i);
    total.calls += size;
    total.repeated += size;
    vars.set('calls', big(total.calls)).set('repeated calls', big(total.repeated));
    if (live(ctx)) {
      arr.mark(i, 'bad');
      vars.mark('repeated calls', 'bad');
      yield v.frame(
        11,
        `${name(i)} again. An earlier route already proved index ${i} is a dead end, but backtracking keeps no notes, so its ${size === 1 ? 'call runs' : `whole subtree of ${big(size)} calls runs`} again.`,
      );
    }
    return false;
  }

  total.calls++;
  stack.push(name(i));
  vars.set('calls', big(total.calls));
  if (i >= last) {
    if (live(ctx)) {
      arr.pointer('i', last).mark(last, 'found');
      yield v.frame(
        8,
        i === last ? `${name(i)}: index ${i} is the last index, so this route works. Return true.` : `${name(i)}: index ${i} lies past the last index ${last}, and a shorter jump would land exactly on it. Return true.`,
      );
    }
    stack.pop();
    return true;
  }

  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    yield v.frame(
      10,
      nums[i] === 0
        ? `${name(i)}: nums[${i}] = 0, so there is no jump to try.`
        : nums[i] === 1
          ? `${name(i)}: the only jump from ${i} is 1 step.`
          : `${name(i)}: try every jump from ${i}, longest first: step = ${nums[i]} down to 1.`,
    );
  }

  for (let step = nums[i]; step >= 1; step--) {
    if (ctx.budget.left <= 0) {
      const tail = rest(ctx.table, nums, i, step);
      total.calls += tail.calls;
      stack.pop();
      if (!tail.value) ctx.solved.add(i);
      return tail.value;
    }
    const j = i + step;
    if (live(ctx)) {
      arr.pointer('i', i).mark(i, 'active').mark(Math.min(j, last), 'compare');
      vars.set('step', step);
      yield v.frame(11, `From ${i}, jump ${step} to index ${j}. Ask ${name(j)} whether the end is reachable from there.`);
    }
    const ok = yield* canReach(ctx, j);
    if (ok) {
      if (live(ctx)) {
        arr.pointer('i', i).mark(i, 'found');
        yield v.frame(12, `${name(j)} is true, so the route through ${j} works and ${name(i)} returns true at once.`);
      }
      stack.pop();
      return true;
    }
    arr.keep(j, 'bad');
    if (live(ctx)) {
      arr.pointer('i', i).mark(i, 'active');
      yield v.frame(
        11,
        step > 1
          ? `Back in ${name(i)}: ${name(j)} failed, so try the next shorter jump.`
          : `Back in ${name(i)}: ${name(j)} failed, and that was the shortest jump.`,
      );
    }
  }

  arr.keep(i, 'bad');
  ctx.solved.add(i);
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'bad');
    yield v.frame(
      15,
      nums[i] === 0
        ? `Index ${i} is a dead end, so ${name(i)} returns false.`
        : `Every jump from ${i} leads to a dead end, so ${name(i)} returns false.`,
    );
  }
  stack.pop();
  return false;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums  (longest jump from i)', nums);
  const vars = v.vars();
  const stack = v.stack('call stack');
  const ctx: Ctx = {
    v,
    nums,
    arr,
    vars,
    stack,
    table: precompute(nums),
    solved: new Set(),
    total: { calls: 0, repeated: 0 },
    budget: { left: frameBudget(nums.length) },
  };
  vars.set('calls', 0).set('repeated calls', 0);
  yield v.frame(3, 'Backtracking: from index 0, try every possible jump and follow each route until it reaches the last index or gets stuck. Indices proven to be dead ends turn red.');

  const answer = yield* canReach(ctx, 0);
  const skipped = ctx.budget.left <= 0;
  arr.pointer('i', null);
  vars.set('calls', big(ctx.total.calls)).set('repeated calls', big(ctx.total.repeated)).mark('calls', 'active');
  yield v.frame(
    3,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after ${big(ctx.total.calls)} call${ctx.total.calls === 1 ? '' : 's'}. The greedy scan needs one look per index. On the stress test every index can reach the 0 just before the end, so backtracking tries every route into it: more than 2¹⁰⁰⁰⁰⁰ calls.`,
  );
  return answer;
};

export default trace;
