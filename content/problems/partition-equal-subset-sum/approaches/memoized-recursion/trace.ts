import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const FRAME_BUDGET = 1500;
const DEPTH_LIMIT = 1000;
const GRID_LIMIT = 2000;

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  grid: GridHandle | null;
  vars: VarsHandle;
  calls: SeqHandle;
  memo: (boolean | null)[][];
  total: { calls: number; hits: number; filled: number; depth: number };
  budget: { left: number };
}

const name = (i: number, left: number) => `reach(${i}, ${left})`;
const flag = (b: boolean) => (b ? 'T' : 'F');

function live(ctx: Ctx): boolean {
  return ctx.budget.left-- > 0;
}

function store(ctx: Ctx, i: number, left: number, found: boolean) {
  ctx.memo[i][left] = found;
  ctx.total.filled++;
  ctx.grid?.set(i, left, flag(found)).keep(i, left, found ? 'found' : 'bad');
}

function finish(ctx: Ctx, i0: number, left0: number): boolean {
  const { nums, memo, total } = ctx;
  const n = nums.length;
  const base = ctx.calls.length;
  const stack: { i: number; left: number; phase: number }[] = [];
  let ret = false;
  const call = (i: number, left: number): boolean => {
    total.calls++;
    total.depth = Math.max(total.depth, base + stack.length + 1);
    if (left === 0) {
      ret = true;
      return false;
    }
    if (i === n || left < 0) {
      ret = false;
      return false;
    }
    const saved = memo[i][left];
    if (saved !== null) {
      total.hits++;
      ret = saved;
      return false;
    }
    stack.push({ i, left, phase: 0 });
    return true;
  };
  if (!call(i0, left0)) return ret;
  let returning = false;
  while (stack.length > 0) {
    const f = stack[stack.length - 1];
    if (!returning) {
      f.phase = 1;
      if (!call(f.i + 1, f.left - nums[f.i])) returning = true;
      continue;
    }
    if (f.phase === 1 && !ret) {
      f.phase = 2;
      returning = !call(f.i + 1, f.left);
      continue;
    }
    store(ctx, f.i, f.left, ret);
    stack.pop();
  }
  return ret;
}

function* reach(ctx: Ctx, i: number, left: number): Generator<Frame, boolean, void> {
  const { v, nums, arr, grid, vars, calls, memo } = ctx;
  const n = nums.length;
  if (calls.length >= DEPTH_LIMIT) ctx.budget.left = -1;
  if (ctx.budget.left <= 0) return finish(ctx, i, left);

  const key = name(i, left);
  ctx.total.calls++;
  vars.set('calls', ctx.total.calls).set('left', left);
  calls.push(key);
  ctx.total.depth = Math.max(ctx.total.depth, calls.length);
  if (left === 0) {
    if (live(ctx)) {
      arr.pointer('i', i < n ? i : null);
      vars.mark('left', 'found');
      yield v.frame(16, `${key}: nothing is left to collect, so the numbers taken so far add up to exactly the target. Return true.`);
    }
    calls.pop();
    return true;
  }
  if (i === n || left < 0) {
    if (live(ctx)) {
      arr.pointer('i', i < n ? i : null);
      vars.mark('left', 'bad');
      yield v.frame(
        19,
        left < 0
          ? `${key}: the last number overshot the target by ${-left}. Return false.`
          : `${key}: every number has been decided, but ${left} is still missing. Return false.`,
      );
    }
    calls.pop();
    return false;
  }
  const saved = memo[i][left];
  if (saved !== null) {
    ctx.total.hits++;
    if (live(ctx)) {
      arr.pointer('i', i).mark(i, 'active');
      grid?.pointer('cell', i, left).mark(i, left, 'active');
      vars.set('memo hits', ctx.total.hits).mark('memo hits', 'found');
      yield v.frame(22, `${key} was already explored: memo[${i}][${left}] = ${flag(saved)}. Return it at once instead of trying both branches again.`);
    }
    calls.pop();
    return saved;
  }

  const x = nums[i];
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, 'active');
    grid?.pointer('cell', i, left).mark(i, left, 'active');
    yield v.frame(24, `memo[${i}][${left}] is null, so explore ${key}: can some of nums[${i}..] add up to ${left}? First take nums[${i}] = ${x} and ask ${name(i + 1, left - x)}.`);
  }
  let found = yield* reach(ctx, i + 1, left - x);
  if (!found) {
    if (live(ctx)) {
      arr.pointer('i', i).mark(i, 'muted');
      grid?.pointer('cell', i, left).mark(i, left, 'active');
      yield v.frame(24, `Back in ${key}: taking ${x} fails. Now leave it out and ask ${name(i + 1, left)}.`);
    }
    found = yield* reach(ctx, i + 1, left);
  }

  store(ctx, i, left, found);
  if (live(ctx)) {
    arr.pointer('i', i).mark(i, found ? 'found' : 'bad');
    grid?.pointer('cell', i, left).mark(i, left, 'active');
    vars.set('memo cells filled', ctx.total.filled);
    yield v.frame(
      25,
      found
        ? `Back in ${key}: a group of nums[${i}..] adds up to ${left}. memo[${i}][${left}] = T, return true.`
        : `Back in ${key}: both branches fail. memo[${i}][${left}] = F, so every later ${key} is a single lookup.`,
    );
  }
  grid?.pointer('cell', null);
  calls.pop();
  return found;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const total = nums.reduce((acc, x) => acc + x, 0);
  const target = Math.floor(total / 2);
  const cells = n * (target + 1);
  const grid = total % 2 === 0 && cells <= GRID_LIMIT
    ? v.grid('memo[i][left]  (empty = null, not explored yet)', Array.from({ length: n }, () => new Array<null>(target + 1).fill(null)), {
      rowLabels: nums.map((x, i) => `${i}: ${x}`),
      colLabels: Array.from({ length: target + 1 }, (_, l) => String(l)),
    })
    : null;
  const vars = v.vars();
  const calls = v.stack('call stack');
  vars.set('total', total).mark('total', 'active');
  yield v.frame(7, `The numbers add up to ${total}. Two equal groups would each need half of that.`);
  if (total % 2 !== 0) {
    vars.mark('total', 'bad');
    yield v.frame(8, `${total} is odd, so it can't be split into two equal whole halves: return false without building a memo.`);
    return false;
  }

  const memo = Array.from({ length: n }, () => new Array<boolean | null>(target + 1).fill(null));
  const ctx: Ctx = {
    v, nums, arr, grid, vars, calls, memo, total: { calls: 0, hits: 0, filled: 0, depth: 0 }, budget: { left: FRAME_BUDGET },
  };
  vars.set('target', target).set('calls', 0).set('memo hits', 0).set('memo cells filled', 0);
  yield v.frame(
    11,
    `target = ${target}. The state is (i, left): which number comes next and how much is still missing. memo has one Boolean per state, ${n} × ${target + 1} = ${cells.toLocaleString('en-US')} cells${grid ? '' : ' (too many to draw here)'}, all null until explored.`,
  );

  const answer = yield* reach(ctx, 0, target);
  const skipped = ctx.budget.left < 0;
  arr.pointer('i', null);
  vars.set('calls', ctx.total.calls).set('memo hits', ctx.total.hits).set('memo cells filled', ctx.total.filled).mark('memo cells filled', 'active');
  yield v.frame(
    11,
    `${skipped ? 'The animation skipped the later calls, but the counters are exact. ' : ''}The answer is ${answer}, after ${ctx.total.calls.toLocaleString('en-US')} call${ctx.total.calls === 1 ? '' : 's'}: each (i, left) is explored at most once. But the memo has ${cells.toLocaleString('en-US')} cells where the boolean row needs ${(target + 1).toLocaleString('en-US')}: at the limits, 200 × 10⁴ = 2·10⁶ cells against 10⁴.`,
  );
  return answer;
};

export default trace;
