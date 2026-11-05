import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  vars: VarsHandle;
  tree: TreeHandle | null;
  found: MapHandle;
  calls: SeqHandle;
  result: number[][];
  steps: number;
  swaps: number;
  frames: number;
  shownBack: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function layout(ctx: Ctx, start: number) {
  const n = ctx.nums.length;
  ctx.arr.setAll(ctx.nums);
  for (let j = 0; j < n; j++) ctx.arr.keep(j, j < start ? 'found' : null);
  if (start < n) ctx.arr.range(start, n - 1);
  else ctx.arr.range(null);
  ctx.arr.pointer('start', start < n ? start : null);
}

function swap(ctx: Ctx, a: number, b: number) {
  const { nums } = ctx;
  const temp = nums[a];
  nums[a] = nums[b];
  nums[b] = temp;
  ctx.swaps++;
  ctx.vars.set('swaps', ctx.swaps);
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const ctx: Ctx = {
    v,
    nums,
    arr: v.array('nums  (placed prefix | free numbers, shaded)', nums),
    vars: v.vars(),
    tree: n <= 3 ? v.tree('decision tree', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
    result: [],
    steps: 0,
    swaps: 0,
    frames: 0,
    shownBack: false,
  };
  ctx.vars.set('loop steps', 0).set('swaps', 0);
  const root = ctx.tree ? ctx.tree.add('·') : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  layout(ctx, 0);
  yield* show(
    ctx,
    4,
    'No used[] array: nums itself is split into the placed prefix nums[0..start − 1] and the free numbers nums[start..]. Swapping a free number into position start places it.',
  );
  yield* backtrack(ctx, 0, root);

  layout(ctx, n);
  ctx.arr.pointer('i', null);
  for (let j = 0; j < n; j++) ctx.arr.keep(j, null);
  ctx.vars.mark('loop steps', 'active');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const usedSteps = usedLoopSteps(n);
  yield v.frame(
    5,
    `${skipped}${plural(ctx.result.length, 'ordering')} after ${plural(ctx.steps, 'loop step')}, ${ctx.steps === 1 ? 'which placed' : 'each placing'} a free number, and nums is back to ${fmt(nums)}. The used[] search makes ${plural(usedSteps.total, 'loop step')} for the same answer, ${usedSteps.wasted} of them on numbers already in the path; at n = 6 it is 1,956 steps against 7,422.`,
  );
  return ctx.result;
};

function* backtrack(ctx: Ctx, start: number, node: string | null): Generator<Frame, void, void> {
  const { nums, arr, vars, tree, calls } = ctx;
  const n = nums.length;
  calls.push(`backtrack(start=${start})`);
  if (start === n) {
    const ordering = [...nums];
    ctx.result.push(ordering);
    const k = ctx.result.length - 1;
    ctx.found.set(k, ordering).mark(k, 'found');
    if (tree && node) tree.keep(node, 'found');
    layout(ctx, n);
    arr.pointer('i', null);
    yield* show(ctx, 14, `start = ${n}: every position is placed. Copy ${fmt(ordering)} into the answer.`);
    calls.pop();
    return;
  }

  for (let i = start; i < n; i++) {
    ctx.steps++;
    vars.set('loop steps', ctx.steps).mark('loop steps', 'active');
    const x = nums[i];
    const displaced = nums[start];
    swap(ctx, start, i);
    const child = tree && node ? tree.addChild(node, nums[start]) : null;
    if (tree && child) tree.mark(child, 'active');
    if (start < n - 1) {
      layout(ctx, start);
      arr.pointer('i', i).mark(start, 'active');
      if (i !== start) arr.mark(i, 'compare');
      const free = nums.slice(start + 1);
      yield* show(
        ctx,
        18,
        i === start
          ? `Position ${start} takes nums[${i}] = ${x}, which is already there: swap(${start}, ${start}) changes nothing. Free for the next positions: ${fmt(free)}.`
          : `Position ${start} takes nums[${i}] = ${x}: swap it with nums[${start}] = ${displaced}. nums is ${fmt(nums)}, and ${displaced} joins the free part ${fmt(free)}.`,
      );
    }
    yield* backtrack(ctx, start + 1, child);

    swap(ctx, start, i);
    if (i !== start) {
      layout(ctx, start);
      arr.pointer('i', i).mark([start, i], 'active');
      if (tree && node) tree.mark(node, 'active');
      const note = ctx.shownBack
        ? `Every ordering with ${x} at position ${start} is recorded. Swap back: nums is ${fmt(nums)} again.`
        : `Every ordering with ${x} at position ${start} is recorded. Swap back: nums is ${fmt(nums)} again, exactly as this call found it, so the next i sees the same free numbers. No check was ever spent on a placed number.`;
      ctx.shownBack = true;
      yield* show(ctx, 20, note);
    }
  }
  calls.pop();
}

function usedLoopSteps(n: number): { total: number; wasted: number } {
  let total = 0;
  let wasted = 0;
  let nodes = 1;
  for (let d = 0; d < n; d++) {
    total += nodes * n;
    wasted += nodes * d;
    nodes *= n - d;
  }
  return { total, wasted };
}

export default trace;
