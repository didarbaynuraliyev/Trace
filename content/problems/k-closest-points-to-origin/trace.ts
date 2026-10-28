import type { Frame, TraceFn, TreeHandle, Viz } from '@viz';

interface Entry {
  idx: number;
  d: number;
}

interface Ctx {
  heap: Entry[];
  tree: TreeHandle;
  v: Viz;
  name: (idx: number) => string;
}

const node = (i: number) => `t${i}`;

const trace: TraceFn<{ points: number[][]; k: number }> = function* ({ points, k }, v) {
  const name = (idx: number) => `(${points[idx][0]}, ${points[idx][1]})`;
  const arr = v.array('points', points.map(([x, y]) => `${x},${y}`));
  const plane = v.graph('plane  (O is the origin, labels are indices)');
  const tree = v.tree(`max-heap by distance²  (the ${k} closest so far)`);
  const vars = v.vars();
  const result: (string | null)[] = new Array(k).fill(null);
  const ctx: Ctx = { heap: [], tree, v, name };
  const { heap } = ctx;
  const answer: number[][] = [];
  let labelled = false;

  plane.node('O', 'O', { x: 0, y: 0 });
  points.forEach(([x, y], i) => plane.node(i, i, { x, y }));
  vars.set('k', k);
  yield v.frame(
    3,
    `Keep the ${k} closest points seen so far in a max-heap ordered by distance. Its root is the farthest of them: the one to beat.`,
  );

  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    const d = x * x + y * y;
    arr.pointer('point', i).mark(i, 'active');
    plane.pointer('point', i).mark(i, 'active').badge(i, `d²=${d}`);
    vars.set('d²', d);
    yield v.frame(
      4,
      i === 0
        ? `${name(i)} has squared distance ${x * x} + ${y * y} = ${d}. Squared distances order points the same way as real ones, so no square roots are needed.`
        : `${name(i)} has squared distance ${x * x} + ${y * y} = ${d}`,
    );
    plane.edge('O', i).keep(i, 'found');
    yield* push(ctx, { idx: i, d });
    if (heap.length > k) {
      const far = heap[0];
      tree.mark(node(0), 'bad');
      plane.mark(far.idx, 'bad').markEdge('O', far.idx, 'bad');
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        6,
        `${heap.length} candidates, but only ${k} may stay. The root ${name(far.idx)} with d² = ${far.d} is the farthest of them, so it can't be among the ${k} closest: evict it.`,
        insight ? 'insight' : undefined,
      );
      yield* pop(ctx, 7);
      plane.removeEdge('O', far.idx).keep(far.idx, 'muted');
      arr.keep(far.idx, 'muted');
      if (far.idx !== i) arr.keep(i, 'done');
    } else {
      arr.keep(i, 'done');
      yield v.frame(6, `${heap.length} of ${k} places used, so ${name(i)} stays without a fight`);
    }
  }
  arr.pointer('point', null);
  plane.pointer('point', null);

  const out = v.array('result', result);
  yield v.frame(10, `Every point outside the heap lost to ${k} closer ones. The ${k} points still in the heap are the answer.`);
  for (let i = 0; i < k; i++) {
    const top = heap[0];
    tree.mark(node(0), 'found');
    yield v.frame(12, `Take the root ${name(top.idx)} out of the heap`);
    yield* pop(ctx, 12);
    answer.push(points[top.idx]);
    out.set(i, `${points[top.idx][0]},${points[top.idx][1]}`).keep(i, 'found');
    arr.keep(top.idx, 'found');
    plane.keep(top.idx, 'found').keepEdge('O', top.idx, 'found');
    yield v.frame(12, `result[${i}] = ${name(top.idx)}`);
  }
  yield v.frame(14, `The ${k} closest point${k === 1 ? ' is' : 's are'} ${answer.map((p) => `(${p[0]}, ${p[1]})`).join(', ')}`);
  return answer;
};

function* push(c: Ctx, entry: Entry): Generator<Frame, void, void> {
  const { heap, tree, v, name } = c;
  heap.push(entry);
  draw(c);
  tree.mark(node(heap.length - 1), 'active');
  yield v.frame(
    5,
    heap.length === 1 ? `The heap is empty, so ${name(entry.idx)} becomes the root` : `${name(entry.idx)} joins the heap at the bottom with key ${entry.d}`,
  );
  let i = heap.length - 1;
  let moved = false;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    tree.mark(node(i), 'active').mark(node(parent), 'compare');
    if (heap[parent].d >= heap[i].d) {
      yield v.frame(5, `${heap[i].d} ≤ its parent ${heap[parent].d}, so the heap order holds and it stays here`);
      return;
    }
    yield v.frame(5, `${heap[i].d} > its parent ${heap[parent].d}: farther points sit higher in this max-heap, so swap them`);
    [heap[i], heap[parent]] = [heap[parent], heap[i]];
    draw(c);
    i = parent;
    moved = true;
  }
  if (moved) {
    tree.mark(node(0), 'active');
    yield v.frame(5, `${name(heap[0].idx)} rises to the root: it is now the farthest candidate`);
  }
}

function* pop(c: Ctx, line: number): Generator<Frame, void, void> {
  const { heap, tree, v, name } = c;
  const removed = heap[0];
  const last = heap.pop()!;
  if (heap.length === 0) {
    draw(c);
    return;
  }
  heap[0] = last;
  draw(c);
  tree.mark(node(0), 'active');
  if (heap.length === 1) {
    yield v.frame(line, `Remove ${name(removed.idx)}. ${name(last.idx)} is the only candidate left, so it becomes the root`);
    return;
  }
  yield v.frame(line, `Remove ${name(removed.idx)}, move the last entry ${name(last.idx)} to the root and let it sink`);
  let i = 0;
  for (;;) {
    const left = 2 * i + 1;
    const right = left + 1;
    if (left >= heap.length) break;
    const child = right < heap.length && heap[right].d > heap[left].d ? right : left;
    tree.mark(node(i), 'active').mark(node(child), 'compare');
    if (heap[i].d >= heap[child].d) {
      yield v.frame(line, `${heap[i].d} ≥ its larger child ${heap[child].d}: the heap is in order again`);
      return;
    }
    yield v.frame(line, `${heap[i].d} < its larger child ${heap[child].d}, so swap them: the farther point must sit above`);
    [heap[i], heap[child]] = [heap[child], heap[i]];
    draw(c);
    i = child;
  }
  tree.mark(node(i), 'active');
  yield v.frame(line, `${heap[i].d} has reached the bottom: the heap is in order again`);
}

function draw(c: Ctx) {
  c.tree.setLevelOrder(c.heap.map((e) => e.d));
}

export default trace;
