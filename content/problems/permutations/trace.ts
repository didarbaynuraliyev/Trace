import type { ArrayHandle, Frame, MapHandle, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  usedArr: ArrayHandle;
  path: ArrayHandle;
  tree: TreeHandle | null;
  found: MapHandle;
  calls: SeqHandle;
  used: boolean[];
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

function setUsed(ctx: Ctx, i: number, value: boolean) {
  ctx.used[i] = value;
  ctx.usedArr.set(i, value).keep(i, value ? 'found' : null);
  ctx.arr.keep(i, value ? 'muted' : null);
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const ctx: Ctx = {
    v,
    nums,
    arr: v.array('nums', nums),
    usedArr: v.array('used', nums.map(() => false)),
    path: v.array('path', []),
    tree: nums.length <= 3 ? v.tree('decision tree', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
    used: nums.map(() => false),
    current: [],
    result: [],
    frames: 0,
    labelled: false,
  };
  const root = ctx.tree ? ctx.tree.add('·') : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  const n = nums.length;
  yield* show(
    ctx,
    4,
    `Fill ${n} positions one at a time. Each position may take any number that is not already in the path, tracked by used[].`,
  );
  yield* backtrack(ctx, root);
  ctx.arr.pointer('i', null);
  ctx.usedArr.pointer('i', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  yield v.frame(5, `${skipped}All ${ctx.result.length} orderings are recorded.`);
  return ctx.result;
};

function* backtrack(ctx: Ctx, node: string | null): Generator<Frame, void, void> {
  const { nums, arr, usedArr, path, tree, calls, used, current } = ctx;
  calls.push(`backtrack(${fmt(current)})`);
  if (current.length === nums.length) {
    ctx.result.push([...current]);
    const k = ctx.result.length - 1;
    ctx.found.set(k, [...current]).mark(k, 'found');
    if (tree && node) tree.keep(node, 'found');
    arr.pointer('i', null);
    usedArr.pointer('i', null);
    yield* show(ctx, 10, `All ${nums.length} positions are filled, so ${fmt(current)} is a complete ordering. Store a copy.`);
    calls.pop();
    return;
  }

  const slot = current.length;
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    arr.pointer('i', i);
    usedArr.pointer('i', i);
    if (tree && node) tree.mark(node, 'active');
    if (used[i]) {
      arr.mark(i, 'bad');
      usedArr.mark(i, 'bad');
      yield* show(ctx, 15, `used[${i}] is true: ${x} already sits in the path, and a number may appear only once. Skip it.`);
      continue;
    }

    setUsed(ctx, i, true);
    current.push(x);
    path.push(x);
    arr.mark(i, 'active');
    path.mark(slot, 'active');
    const child = tree && node ? tree.addChild(node, x) : null;
    if (tree && child) tree.mark(child, 'active');
    yield* show(
      ctx,
      18,
      `Position ${slot} takes nums[${i}] = ${x}. Setting used[${i}] = true keeps deeper calls from picking it again.`,
    );
    yield* backtrack(ctx, child);

    current.pop();
    path.pop();
    setUsed(ctx, i, false);
    arr.pointer('i', i).mark(i, 'active');
    usedArr.pointer('i', i).mark(i, 'active');
    if (tree && node) tree.mark(node, 'active');
    const label = !ctx.labelled && current.length === nums.length - 2 ? 'insight' : undefined;
    if (label) ctx.labelled = true;
    const more = used.some((u, j) => j > i && !u);
    const tail = more
      ? `position ${slot} can try the next unused number, and ${x} is free for later positions.`
      : `${x} is free again, and no later number is free for position ${slot}.`;
    const head = slot === nums.length - 1
      ? `Back from ${fmt([...current, x])}.`
      : `Every ordering that starts with ${fmt([...current, x])} is recorded.`;
    yield* show(ctx, 21, `${head} Remove ${x} and set used[${i}] = false: ${tail}`, label);
  }
  calls.pop();
}

export default trace;
