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

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const ctx: Ctx = {
    v,
    nums,
    arr: v.array('nums', nums),
    path: v.array('path', []),
    tree: nums.length <= 4 ? v.tree('decision tree', [], { mode: 'nary' }) : null,
    found: v.map('result'),
    calls: v.stack('call stack'),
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
    `Every number is either in a subset or out of it. ${n} independent in/out decisions give 2^${n} = ${2 ** n} subsets.`,
  );
  yield* backtrack(ctx, 0, root);
  ctx.arr.pointer('index', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  yield v.frame(5, `${skipped}All ${ctx.result.length} subsets are recorded, each exactly once.`);
  return ctx.result;
};

function* backtrack(ctx: Ctx, index: number, node: string | null): Generator<Frame, void, void> {
  const { nums, arr, path, tree, calls, current } = ctx;
  calls.push(`backtrack(${index}, ${fmt(current)})`);
  if (index === nums.length) {
    ctx.result.push([...current]);
    const k = ctx.result.length - 1;
    ctx.found.set(k, [...current]).mark(k, 'found');
    if (tree && node) tree.keep(node, 'found');
    arr.pointer('index', null);
    yield* show(
      ctx,
      10,
      current.length
        ? `index = ${index}: all ${nums.length} numbers are decided, so the path ${fmt(current)} is one subset. Store a copy of it.`
        : `index = ${index} and every number was left out: the empty subset [] counts too.`,
    );
    calls.pop();
    return;
  }

  const x = nums[index];
  current.push(x);
  path.push(x);
  arr.pointer('index', index).keep(index, 'found').mark(index, 'active');
  const takeNode = tree && node ? tree.addChild(node, x, 'in') : null;
  if (tree && takeNode) tree.mark(takeNode, 'active');
  yield* show(ctx, 13, `Decide about nums[${index}] = ${x}. First branch: put it in, so the path becomes ${fmt(current)}.`);
  yield* backtrack(ctx, index + 1, takeNode);

  current.pop();
  path.pop();
  arr.pointer('index', index).keep(index, 'muted').mark(index, 'active');
  const skipNode = tree && node ? tree.addChild(node, x, 'out') : null;
  if (tree && skipNode) tree.keep(skipNode, 'muted').mark(skipNode, 'active');
  const label = !ctx.labelled && index === nums.length - 1 ? 'insight' : undefined;
  if (label) ctx.labelled = true;
  yield* show(
    ctx,
    15,
    current.length
      ? `Every subset that extends ${fmt(current)} with ${x} is recorded. Remove ${x} and explore the second branch: ${fmt(current)} without ${x}.`
      : `Every subset containing ${x} is recorded. Remove ${x} and explore the second branch: the subsets without it.`,
    label,
  );
  yield* backtrack(ctx, index + 1, skipNode);
  arr.keep(index, null);
  calls.pop();
}

export default trace;
