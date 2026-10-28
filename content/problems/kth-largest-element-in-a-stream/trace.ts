import type { Frame, TraceFn, TreeHandle, VarsHandle, Viz } from '@viz';

interface Input {
  ops: string[];
  args: (number | number[])[][];
}

interface Ctx {
  heap: number[];
  tree: TreeHandle;
  vars: VarsHandle;
  v: Viz;
  k: number;
  state: { labelled: boolean };
}

const node = (i: number) => `t${i}`;

const ordinal = (k: number) =>
  `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][k % 10] ?? 'th')}`;

const trace: TraceFn<Input> = function* ({ ops, args }, v) {
  const k = args[0][0] as number;
  const nums = args[0][1] as number[];
  const calls = v.array('calls', ops.map((op, i) => (i === 0 ? 'new' : `${op}(${args[i][0]})`)));
  const input = v.array('nums  (seen by the constructor)', nums);
  const tree = v.tree(`min-heap  (the ${k} largest so far)`);
  const vars = v.vars();
  const ctx: Ctx = { heap: [], tree, vars, v, k, state: { labelled: false } };
  const out: (number | null)[] = [null];

  vars.set('k', k);
  calls.pointer('op', 0).mark(0, 'active');
  yield v.frame(
    6,
    k === 1
      ? 'Keep only the largest value seen so far in a min-heap of size 1. Its root is the answer.'
      : `Keep only the ${k} largest values in a min-heap. The smallest of them sits at the root, and that is exactly the ${ordinal(k)} largest.`,
  );

  for (let i = 0; i < nums.length; i++) {
    input.pointer('num', i).mark(i, 'active');
    yield v.frame(8, `The constructor treats ${nums[i]} as an ordinary add`);
    yield* add(nums[i], ctx, true);
    input.keep(i, 'done');
  }
  input.pointer('num', null);
  calls.keep(0, 'done');

  for (let i = 1; i < ops.length; i++) {
    calls.pointer('op', i).mark(i, 'active');
    out.push(yield* add(args[i][0] as number, ctx, false));
    calls.keep(i, 'done');
  }
  return out;
};

function* add(val: number, c: Ctx, building: boolean): Generator<Frame, number, void> {
  const { heap, tree, vars, v, k } = c;
  vars.set('val', val);
  heap.push(val);
  tree.setLevelOrder(heap);
  tree.mark(node(heap.length - 1), 'active');
  yield v.frame(
    13,
    heap.length === 1 ? `The heap is empty, so ${val} becomes the root` : `${val} takes the next free slot at the bottom of the heap`,
  );
  yield* siftUp(c);

  if (heap.length > k) {
    tree.mark(node(0), 'bad');
    const insight = !c.state.labelled;
    c.state.labelled = true;
    yield v.frame(
      14,
      `${heap.length} values, but only ${k} may stay. The root ${heap[0]} has ${k} values at least as big, so it can never be the ${ordinal(k)} largest again: drop it.`,
      insight ? 'insight' : undefined,
    );
    yield* pop(c);
  } else {
    yield v.frame(14, `${heap.length} of ${k} slots used, so nothing has to go yet`);
  }

  if (building) return heap[0];
  tree.mark(node(0), 'found');
  vars.set('returned', heap[0]).mark('returned', 'found');
  yield v.frame(
    17,
    k === 1
      ? `The heap holds just the largest value, ${heap[0]}, so return it`
      : `Return the root ${heap[0]}: the smallest of the ${k} largest values is the ${ordinal(k)} largest overall`,
  );
  return heap[0];
}

function* siftUp(c: Ctx): Generator<Frame, void, void> {
  const { heap, tree, v } = c;
  let i = heap.length - 1;
  let moved = false;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    tree.mark(node(i), 'active').mark(node(parent), 'compare');
    if (heap[parent] <= heap[i]) {
      yield v.frame(13, `${heap[i]} ≥ its parent ${heap[parent]}, so the heap order holds and it stays here`);
      return;
    }
    yield v.frame(13, `${heap[i]} < its parent ${heap[parent]}: in a min-heap smaller values sit higher, so swap them`);
    [heap[i], heap[parent]] = [heap[parent], heap[i]];
    tree.setLevelOrder(heap);
    i = parent;
    moved = true;
  }
  if (moved) {
    tree.mark(node(0), 'active');
    yield v.frame(13, `${heap[0]} rises to the root: it is the new smallest value in the heap`);
  }
}

function* pop(c: Ctx): Generator<Frame, void, void> {
  const { heap, tree, v } = c;
  const removed = heap[0];
  const last = heap.pop()!;
  heap[0] = last;
  tree.setLevelOrder(heap);
  tree.mark(node(0), 'active');
  if (heap.length === 1) {
    yield v.frame(15, `Remove ${removed}. ${last} is the only value left, so it becomes the root`);
    return;
  }
  yield v.frame(15, `Remove ${removed} and move the last value ${last} up to the root, then let it sink to its place`);
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = left + 1;
    if (left >= heap.length) break;
    const child = right < heap.length && heap[right] < heap[left] ? right : left;
    tree.mark(node(i), 'active').mark(node(child), 'compare');
    if (heap[i] <= heap[child]) {
      yield v.frame(15, `${heap[i]} ≤ its smaller child ${heap[child]}: the heap is in order again`);
      return;
    }
    yield v.frame(15, `${heap[i]} > its smaller child ${heap[child]}, so swap them: the smaller value must sit above`);
    [heap[i], heap[child]] = [heap[child], heap[i]];
    tree.setLevelOrder(heap);
    i = child;
  }
  tree.mark(node(i), 'active');
  yield v.frame(15, `${heap[i]} has reached the bottom: the heap is in order again`);
}

export default trace;
