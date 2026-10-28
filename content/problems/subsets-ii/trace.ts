import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  path: ArrayHandle;
  tree: TreeHandle | null;
  found: MapHandle;
  calls: SeqHandle;
  current: number[];
  result: number[][];
  frames: number;
  labelled: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

function focus(ctx: Ctx, start: number) {
  const n = ctx.nums.length;
  if (start < n) ctx.arr.range(start, n - 1);
  else ctx.arr.range(null);
  for (let j = 0; j < n; j++) ctx.arr.keep(j, j < start ? 'muted' : null);
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const ctx: Ctx = {
    v,
    nums,
    arr: v.array('nums', nums),
    path: v.array('path', []),
    tree: nums.length <= 4 ? v.tree('decision tree  (every node is a subset)', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
    current: [],
    result: [],
    frames: 0,
    labelled: false,
  };
  yield* show(ctx, 3, 'List every distinct subset. Equal values must not produce the same subset twice.');
  nums.sort((a, b) => a - b);
  ctx.arr.setAll(nums);
  yield* show(ctx, 4, 'Sort first so equal values sit next to each other. A repeat is then just "same value as my left neighbour".');
  const root = ctx.tree ? ctx.tree.add('[]') : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* backtrack(ctx, 0, root);
  ctx.arr.pointer('i', null).range(null);
  for (let j = 0; j < nums.length; j++) ctx.arr.keep(j, null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  yield v.frame(6, `${skipped}All ${ctx.result.length} distinct subsets are recorded, none of them twice.`);
  return ctx.result;
};

function* backtrack(ctx: Ctx, start: number, node: string | null): Generator<Frame, void, void> {
  const { nums, arr, path, tree, calls, current } = ctx;
  calls.push(`backtrack(start=${start}, ${fmt(current)})`);
  focus(ctx, start);
  arr.pointer('i', null);
  ctx.result.push([...current]);
  const k = ctx.result.length - 1;
  ctx.found.set(k, [...current]).mark(k, 'found');
  if (tree && node) tree.keep(node, 'found').mark(node, 'active');
  yield* show(
    ctx,
    10,
    !current.length
      ? 'The empty path is the empty subset, so record []. Next, try every possible first element.'
      : start < nums.length
        ? `Every path is a subset, so record ${fmt(current)}. Next, try extending it with one element from index ${start} on.`
        : `Every path is a subset, so record ${fmt(current)}. No elements are left to add after it.`,
  );

  for (let i = start; i < nums.length; i++) {
    const x = nums[i];
    focus(ctx, start);
    arr.pointer('i', i);
    if (tree && node) tree.mark(node, 'active');
    if (i > start && x === nums[i - 1]) {
      arr.mark(i, 'bad').mark(i - 1, 'compare');
      if (tree && node) tree.keep(tree.addChild(node, x), 'bad');
      const label = ctx.labelled ? undefined : 'insight';
      ctx.labelled = true;
      yield* show(
        ctx,
        13,
        `nums[${i}] = ${x} equals nums[${i - 1}], which this call already used as element #${current.length + 1}. Everything it could build was recorded then, so skip it.`,
        label,
      );
      continue;
    }

    current.push(x);
    path.push(x);
    arr.mark(i, 'active');
    const child = tree && node ? tree.addChild(node, x) : null;
    if (tree && child) tree.mark(child, 'active');
    yield* show(ctx, 15, `Add nums[${i}] = ${x}: path ${fmt(current)}. The next call may only pick from index ${i + 1} on.`);
    yield* backtrack(ctx, i + 1, child);

    current.pop();
    path.pop();
    focus(ctx, start);
    arr.pointer('i', i).mark(i, 'active');
    if (tree && node) tree.mark(node, 'active');
    yield* show(ctx, 17, `Every subset that extends ${fmt([...current, x])} is recorded. Remove ${x} and try the next index.`);
  }
  calls.pop();
}

export default trace;
