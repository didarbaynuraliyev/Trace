import type { Frame, TraceFn, TreeHandle, Viz } from '@viz';

interface Entry {
  val: number;
  idx: number;
}

interface Ctx {
  heap: Entry[];
  tree: TreeHandle;
  v: Viz;
}

const node = (i: number) => `t${i}`;

const ordinal = (k: number) =>
  `${k}${k % 100 >= 11 && k % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][k % 10] ?? 'th')}`;

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const arr = v.array('nums', nums);
  const tree = v.tree(`min-heap  (the ${k} largest so far)`);
  const vars = v.vars();
  const ctx: Ctx = { heap: [], tree, v };
  const { heap } = ctx;
  let labelled = false;

  vars.set('k', k);
  yield v.frame(
    3,
    `Scan once and keep only the ${k} largest values seen so far in a min-heap. Its root, the smallest of them, is the ${ordinal(k)} largest so far.`,
  );

  for (let i = 0; i < nums.length; i++) {
    arr.pointer('num', i).mark(i, 'active');
    arr.keep(i, 'found');
    yield* push(ctx, { val: nums[i], idx: i });
    if (heap.length > k) {
      const weakest = heap[0];
      tree.mark(node(0), 'bad');
      arr.mark(weakest.idx, 'bad');
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        6,
        `${heap.length} values, only ${k} may stay. The root ${weakest.val} has ${k} values at least as large in the heap, so it can't be the ${ordinal(k)} largest: drop it.`,
        insight ? 'insight' : undefined,
      );
      arr.keep(weakest.idx, 'muted');
      yield* pop(ctx);
    } else {
      yield v.frame(6, `${heap.length} of ${k} places used, so nothing is dropped yet`);
    }
  }
  arr.pointer('num', null);

  tree.mark(node(0), 'found');
  arr.mark(heap[0].idx, 'active');
  vars.set('answer', heap[0].val).mark('answer', 'found');
  yield v.frame(
    10,
    k === 1
      ? `The heap holds the largest value, ${heap[0].val}`
      : `The heap holds the ${k} largest values. Its root ${heap[0].val} is the smallest of them, which makes it the ${ordinal(k)} largest overall.`,
  );
  return heap[0].val;
};

function* push(c: Ctx, entry: Entry): Generator<Frame, void, void> {
  const { heap, tree, v } = c;
  heap.push(entry);
  draw(c);
  tree.mark(node(heap.length - 1), 'active');
  yield v.frame(
    5,
    heap.length === 1 ? `The heap is empty, so ${entry.val} becomes the root` : `${entry.val} takes the next free slot at the bottom of the heap`,
  );
  let i = heap.length - 1;
  let moved = false;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    tree.mark(node(i), 'active').mark(node(parent), 'compare');
    if (heap[parent].val <= heap[i].val) {
      yield v.frame(5, `${heap[i].val} ≥ its parent ${heap[parent].val}, so the heap order holds and it stays here`);
      return;
    }
    yield v.frame(5, `${heap[i].val} < its parent ${heap[parent].val}: in a min-heap smaller values sit higher, so swap them`);
    [heap[i], heap[parent]] = [heap[parent], heap[i]];
    draw(c);
    i = parent;
    moved = true;
  }
  if (moved) {
    tree.mark(node(0), 'active');
    yield v.frame(5, `${heap[0].val} rises to the root: it is the new smallest value in the heap`);
  }
}

function* pop(c: Ctx): Generator<Frame, void, void> {
  const { heap, tree, v } = c;
  const removed = heap[0];
  const last = heap.pop()!;
  heap[0] = last;
  draw(c);
  tree.mark(node(0), 'active');
  if (heap.length === 1) {
    yield v.frame(7, `Remove ${removed.val}. ${last.val} is the only value left, so it becomes the root`);
    return;
  }
  yield v.frame(7, `Remove ${removed.val}, move the last value ${last.val} up to the root and let it sink`);
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = left + 1;
    if (left >= heap.length) break;
    const child = right < heap.length && heap[right].val < heap[left].val ? right : left;
    tree.mark(node(i), 'active').mark(node(child), 'compare');
    if (heap[i].val <= heap[child].val) {
      yield v.frame(7, `${heap[i].val} ≤ its smaller child ${heap[child].val}: the heap is in order again`);
      return;
    }
    yield v.frame(7, `${heap[i].val} > its smaller child ${heap[child].val}, so swap them: the smaller value must sit above`);
    [heap[i], heap[child]] = [heap[child], heap[i]];
    draw(c);
    i = child;
  }
  tree.mark(node(i), 'active');
  yield v.frame(7, `${heap[i].val} has reached the bottom: the heap is in order again`);
}

function draw(c: Ctx) {
  c.tree.setLevelOrder(c.heap.map((e) => e.val));
}

export default trace;
