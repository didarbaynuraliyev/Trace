import type { TraceFn } from '@viz';

interface Entry {
  cost: number;
  point: number;
  from: number;
}

const FRAME_BUDGET = 1500;
const SHOWN_ENTRIES = 63;

function offer(heap: Entry[], x: Entry) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const parent = (i - 1) >>> 1;
    if (x.cost >= heap[parent].cost) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = x;
}

function poll(heap: Entry[]): Entry {
  const top = heap[0];
  const x = heap.pop()!;
  const size = heap.length;
  if (size === 0) return top;
  let i = 0;
  const half = size >>> 1;
  while (i < half) {
    let child = 2 * i + 1;
    const right = child + 1;
    if (right < size && heap[child].cost > heap[right].cost) child = right;
    if (x.cost <= heap[child].cost) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
  return top;
}

const trace: TraceFn<{ points: number[][] }> = function* ({ points }, v) {
  const n = points.length;
  const most = (n * (n - 1)) / 2 + 1;
  const plane = v.graph('plane  (green = links taken so far)');
  const tree = v.tree(
    most > SHOWN_ENTRIES
      ? `heap  (cost→point, cheapest on top; only the top ${SHOWN_ENTRIES} entries are drawn)`
      : 'heap  (cost→point, cheapest on top)',
  );
  const vars = v.vars();
  const heap: Entry[] = [];
  const inTree = new Array<boolean>(n).fill(false);
  const cheapestPushed = new Array<number>(n).fill(Infinity);
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const draw = () => tree.setLevelOrder(heap.slice(0, SHOWN_ENTRIES).map((e) => `${e.cost}→${e.point}`));

  points.forEach(([x, y], i) => plane.node(i, i, { x, y }));
  offer(heap, { cost: 0, point: 0, from: -1 });
  let pushes = 1;
  let stale = 0;
  let largest = 1;
  draw();
  vars.set('total', 0).set('added', 0).set('pushes', 1).set('stale pops', 0);
  yield v.frame(
    6,
    'Start with the entry 0→0: point 0 joins for free. The heap holds candidate links as cost→point, and the cheapest one is always on top.',
  );

  let total = 0;
  let added = 0;
  let explainedStale = false;
  let explainedDominated = false;
  while (added < n) {
    const top = poll(heap);
    const { cost, point, from } = top;
    if (inTree[point]) {
      stale++;
      vars.set('stale pops', stale);
      if (!live()) continue;
      draw();
      plane.mark(point, 'bad');
      vars.mark('stale pops', 'bad');
      yield v.frame(
        13,
        explainedStale
          ? `Pop ${cost}→${point}: point ${point} is already in the tree. Stale, skip it.`
          : `Pop ${cost}→${point}: point ${point} is already in the tree, through a cheaper link that came out first. This entry is stale: it was pushed, sifted and popped for nothing.`,
      );
      explainedStale = true;
      continue;
    }

    inTree[point] = true;
    total += cost;
    added++;
    plane.keep(point, 'found');
    if (from >= 0) plane.edge(from, point, cost).keepEdge(from, point, 'found');
    vars.set('total', total).set('added', added);
    if (live()) {
      draw();
      plane.mark(point, 'active');
      vars.mark('total', 'active');
      yield v.frame(
        16,
        from < 0
          ? 'Pop 0→0: point 0 starts the tree. total = 0.'
          : `Pop ${cost}→${point}, the cheapest entry: point ${point} joins through ${from}–${point}. total = ${total - cost} + ${cost} = ${total}.`,
      );
    }

    const fresh = new Set<Entry>();
    const useless = new Set<Entry>();
    for (let i = 0; i < n; i++) {
      if (inTree[i]) continue;
      const d = Math.abs(points[point][0] - points[i][0]) + Math.abs(points[point][1] - points[i][1]);
      const entry = { cost: d, point: i, from: point };
      if (cheapestPushed[i] <= d) useless.add(entry);
      cheapestPushed[i] = Math.min(cheapestPushed[i], d);
      offer(heap, entry);
      fresh.add(entry);
      pushes++;
    }
    largest = Math.max(largest, heap.length);
    vars.set('pushes', pushes);
    if (fresh.size === 0 || !live()) continue;
    const ids = draw();
    heap.slice(0, SHOWN_ENTRIES).forEach((e, i) => {
      if (fresh.has(e)) tree.mark(ids[i], useless.has(e) ? 'bad' : 'active');
    });
    vars.mark('pushes', 'active');
    const listed = [...fresh].map((e) => `${e.cost}→${e.point}`).join(', ');
    let note =
      fresh.size === 1
        ? `Push a link from ${point} to the last outside point: ${listed}.`
        : `Push a link from ${point} to each of the ${fresh.size} outside points: ${listed}.`;
    if (useless.size > 0) {
      note += explainedDominated
        ? ` Red: ${[...useless].map((e) => `${e.cost}→${e.point}`).join(', ')} can never be used.`
        : ` ${useless.size === 1 ? 'One of them (red) costs' : `${useless.size} of them (red) cost`} no less than a link already waiting for the same point, so it can only come out stale. The array version would just keep the cheaper number.`;
      explainedDominated = true;
    }
    yield v.frame(20, note);
  }

  vars.mark('total', 'found').mark('pushes', 'active');
  yield v.frame(
    24,
    n === 1
      ? 'A single point needs no links, so the cost is 0.'
      : `${budget < 0 ? 'The animation skipped some steps. ' : ''}All ${n} points are joined for ${total}, after ${pushes} pushes, ${stale} stale pops and up to ${largest} entries in the heap; ${heap.length} are still in it, never needed. At 2000 points that is 2·10⁶ pushes into a heap of up to about 2·10⁶ entries, where the array version keeps one number per point.`,
  );
  return total;
};

export default trace;
