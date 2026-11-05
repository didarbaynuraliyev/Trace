import type { ArrayHandle, Frame, SeqHandle, SetHandle, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  nums: number[];
  arr: ArrayHandle;
  path: ArrayHandle;
  tree: TreeHandle | null;
  vars: VarsHandle;
  seen: SetHandle;
  calls: SeqHandle;
  current: number[];
  taken: boolean[];
  result: number[][];
  keys: Set<string>;
  callCount: number;
  built: number;
  thrown: number;
  frames: number;
  shownDoomed: boolean;
}

const fmt = (xs: readonly number[]) => `[${xs.join(', ')}]`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function doomedAt(nums: number[], taken: boolean[], index: number): number {
  for (let k = 1; k < index; k++) {
    if (nums[k] === nums[k - 1] && taken[k] && !taken[k - 1]) return k;
  }
  return -1;
}

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const original = [...nums];
  const ctx: Ctx = {
    v,
    nums,
    arr: v.array('nums', nums),
    path: v.array('path', []),
    tree: nums.length <= 4 ? v.tree('decision tree  (every leaf is built)', [], { mode: 'nary' }) : null,
    vars: v.vars(),
    seen: v.set('seen  (HashSet of lists)'),
    calls: v.stack('call stack'),
    current: [],
    taken: nums.map(() => false),
    result: [],
    keys: new Set<string>(),
    callCount: 0,
    built: 0,
    thrown: 0,
    frames: 0,
    shownDoomed: false,
  };
  ctx.vars.set('calls', 0).set('subsets built', 0).set('thrown away', 0);
  nums.sort((a, b) => a - b);
  ctx.arr.setAll(nums);
  yield* show(
    ctx,
    3,
    `${fmt(original) === fmt(nums) ? `${fmt(nums)} is already sorted` : `Sort ${fmt(original)} into ${fmt(nums)}`}. Every subset is then built in ascending order, so two ways of building the same subset give equal lists, and a HashSet can recognise the repeat.`,
  );
  const root = ctx.tree ? ctx.tree.add('·') : null;
  if (ctx.tree) ctx.tree.setRoot(root);
  yield* build(ctx, 0, root);

  ctx.arr.pointer('index', null);
  for (let j = 0; j < nums.length; j++) ctx.arr.keep(j, null);
  ctx.vars.mark('subsets built', 'active');
  if (ctx.thrown) ctx.vars.mark('thrown away', 'bad');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const best = countDistinctCalls(nums);
  yield v.frame(
    6,
    `${skipped}${plural(ctx.callCount, 'call')} built all ${ctx.built} subsets and threw ${ctx.thrown} away, so the set's ${ctx.result.length} lists become the answer. The same-depth skip makes ${plural(best, 'call')}, one per distinct subset, and never builds a repeat.`,
  );
  return ctx.result;
};

function* build(ctx: Ctx, index: number, node: string | null): Generator<Frame, void, void> {
  const { nums, arr, path, tree, vars, calls, current, taken } = ctx;
  ctx.callCount++;
  vars.set('calls', ctx.callCount);
  calls.push(`build(${index}, ${fmt(current)})`);
  if (index === nums.length) {
    const subset = [...current];
    const key = fmt(subset);
    ctx.built++;
    vars.set('subsets built', ctx.built).mark('subsets built', 'active');
    arr.pointer('index', null);
    if (ctx.keys.has(key)) {
      ctx.thrown++;
      vars.set('thrown away', ctx.thrown).mark('thrown away', 'bad');
      ctx.seen.mark(key, 'compare');
      if (tree && node) tree.keep(node, 'bad');
      const k = doomedAt(nums, taken, index);
      const why = k >= 0 ? ` This copy took nums[${k}] and left out nums[${k - 1}], an equal ${nums[k]}.` : '';
      yield* show(
        ctx,
        11,
        ctx.thrown === 1
          ? `${key} is already in the set, so seen.add returns false.${why} The copy was built and hashed for nothing: thrown away #1.`
          : `${key} again: seen.add returns false.${why} Thrown away #${ctx.thrown}.`,
      );
    } else {
      ctx.keys.add(key);
      ctx.result.push(subset);
      ctx.seen.add(key).mark(key, 'found');
      if (tree && node) tree.keep(node, 'found');
      yield* show(
        ctx,
        11,
        current.length
          ? `All ${nums.length} numbers are decided: ${key} is new, so seen.add keeps the copy.`
          : 'Every number was left out: the empty subset [] is new, so seen.add keeps it.',
      );
    }
    calls.pop();
    return;
  }

  const x = nums[index];
  current.push(x);
  path.push(x);
  taken[index] = true;
  arr.pointer('index', index).keep(index, 'found').mark(index, 'active');
  const takeNode = tree && node ? tree.addChild(node, x, 'in') : null;
  const doomed = doomedAt(nums, taken, index + 1) === index;
  if (tree && takeNode) {
    if (doomed) tree.keep(takeNode, 'bad');
    tree.mark(takeNode, 'active');
  }
  let note = `Decide about nums[${index}] = ${x}. First branch: put it in, so the path becomes ${fmt(current)}.`;
  if (doomed) {
    arr.mark(index - 1, 'compare');
    note = ctx.shownDoomed
      ? `Take nums[${index}] = ${x} after leaving out the equal nums[${index - 1}]: path ${fmt(current)}. Everything below repeats earlier subsets.`
      : `Take nums[${index}] = ${x} after leaving out nums[${index - 1}], which is also ${x}: path ${fmt(current)}. Every subset below was already built with nums[${index - 1}] instead, yet this branch is explored in full.`;
    ctx.shownDoomed = true;
  }
  yield* show(ctx, 14, note);
  yield* build(ctx, index + 1, takeNode);

  current.pop();
  path.pop();
  taken[index] = false;
  arr.pointer('index', index).keep(index, 'muted').mark(index, 'active');
  const skipNode = tree && node ? tree.addChild(node, x, 'out') : null;
  if (tree && skipNode) tree.keep(skipNode, 'muted').mark(skipNode, 'active');
  yield* show(
    ctx,
    16,
    current.length
      ? `Remove ${x} and explore the second branch: ${fmt(current)} without nums[${index}].`
      : `Remove ${x} and explore the second branch: the subsets without nums[${index}].`,
  );
  yield* build(ctx, index + 1, skipNode);
  arr.keep(index, null);
  calls.pop();
}

function countDistinctCalls(sorted: number[]): number {
  let count = 0;
  const visit = (start: number) => {
    count++;
    for (let i = start; i < sorted.length; i++) {
      if (i > start && sorted[i] === sorted[i - 1]) continue;
      visit(i + 1);
    }
  };
  visit(0);
  return count;
}

export default trace;
