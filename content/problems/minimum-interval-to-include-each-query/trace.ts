import type { GridHandle, Mark, TraceFn } from '@viz';

type Interval = [number, number];
interface Entry {
  size: number;
  end: number;
  row: number;
}

const show = ([s, e]: Interval) => `[${s},${e}]`;
const glyph = (t: number, [s, e]: Interval) => (s === e ? '[ ]' : t === s ? '[' : t === e ? ']' : '━');
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function offer(heap: Entry[], x: Entry): number {
  let k = heap.length;
  heap.push(x);
  while (k > 0) {
    const parent = (k - 1) >>> 1;
    if (x.size >= heap[parent].size) break;
    heap[k] = heap[parent];
    k = parent;
  }
  heap[k] = x;
  return k;
}

function poll(heap: Entry[]): Entry {
  const top = heap[0];
  const x = heap.pop()!;
  const n = heap.length;
  if (n === 0) return top;
  let k = 0;
  while (k < n >>> 1) {
    let child = 2 * k + 1;
    if (child + 1 < n && heap[child].size > heap[child + 1].size) child++;
    if (x.size <= heap[child].size) break;
    heap[k] = heap[child];
    k = child;
  }
  heap[k] = x;
  return top;
}

function axis(points: number[]): { cols: number[]; compressed: boolean } | null {
  if (points.length === 0) return null;
  let lo = points[0];
  let hi = points[0];
  for (const p of points) {
    lo = Math.min(lo, p);
    hi = Math.max(hi, p);
  }
  if (hi - lo < 20) return { cols: Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), compressed: false };
  const distinct = [...new Set(points)].sort((a, b) => a - b);
  return distinct.length <= 20 ? { cols: distinct, compressed: true } : null;
}

function timeline(grid: GridHandle | null, cols: number[]) {
  const span = ([s, e]: Interval) => cols.flatMap((t, c) => (s <= t && t <= e ? [c] : []));
  return {
    paint(row: number, iv: Interval) {
      cols.forEach((t, c) => grid?.set(row, c, iv[0] <= t && t <= iv[1] ? glyph(t, iv) : ''));
    },
    keep(row: number, iv: Interval, mark: Mark | null) {
      for (const c of span(iv)) grid?.keep(row, c, mark);
    },
    mark(row: number, iv: Interval, mark: Mark) {
      for (const c of span(iv)) grid?.mark(row, c, mark);
    },
  };
}

const trace: TraceFn<{ intervals: number[][]; queries: number[] }> = function* ({ intervals, queries }, v) {
  const n = intervals.length;
  const m = queries.length;
  const items: Interval[] = intervals.map(([s, e]): Interval => [s, e]).sort((a, b) => a[0] - b[0]);
  const qs = v.array('queries', queries);
  const ax = n <= 12 ? axis([...intervals.flat(), ...queries]) : null;
  const cols = ax?.cols ?? [];
  const row = n;
  const grid = ax
    ? v.grid(
        ax.compressed ? 'timeline  (only the values that appear get a column)' : 'timeline',
        Array.from({ length: n + 1 }, () => cols.map(() => '')),
        { rowLabels: [...items.map(show), 'queries'], colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const tree = v.tree('heap  (size,end: smallest size on top)');
  const ans = v.array('answer', queries.map(() => null));
  const heap: Entry[] = [];
  const answer: number[] = new Array<number>(m).fill(0);
  const colOf = (q: number) => cols.indexOf(q);

  items.forEach((iv, r) => {
    line.paint(r, iv);
    line.keep(r, iv, 'muted');
  });
  for (const q of queries) if (colOf(q) >= 0) grid?.set(row, colOf(q), '?');
  yield v.frame(
    3,
    `Sort the ${plural(n, 'interval')} by start, one per row. They stay dimmed until the sweep reaches them. The bottom row marks every query value with ?.`,
  );

  const order = queries.map((_, k) => k).sort((a, b) => queries[a] - queries[b]);
  yield v.frame(
    8,
    m <= 8
      ? `Answer the queries from the smallest value to the largest: ${order.map((k) => `${queries[k]} (index ${k})`).join(', ')}. Each answer goes back to its original index.`
      : 'Answer the queries from the smallest value to the largest. Each answer goes back to its original index.',
  );

  const redraw = () => tree.setLevelOrder(heap.map((x) => `${x.size},${x.end}`));
  yield v.frame(9, 'The heap will hold the intervals that start at or before the current query, with the smallest size on top.');

  let i = 0;
  let stopShown = -1;
  let labelled = false;
  let lazyShown = false;
  let prev: number | null = null;
  for (const k of order) {
    const q = queries[k];
    const c = colOf(q);
    qs.pointer('k', k).mark(k, 'active');
    if (c >= 0) grid?.pointer('q', row, c).mark(row, c, 'active');
    yield v.frame(13, prev === q ? `Next query: queries[${k}] = ${q}, the same value as the previous one.` : `Next query: queries[${k}] = ${q}.`);
    prev = q;

    while (i < n && items[i][0] <= q) {
      const [s, e] = items[i];
      const size = e - s + 1;
      const at = offer(heap, { size, end: e, row: i });
      tree.mark(redraw()[at], 'active');
      line.keep(i, items[i], null);
      line.mark(i, items[i], 'active');
      yield v.frame(
        15,
        `${show(items[i])} starts at ${s} ≤ ${q}, so it may contain ${q} or a later query. Push its size ${e} − ${s} + 1 = ${size} together with its end ${e}.`,
      );
      i++;
    }

    if (i < n && stopShown !== i) {
      stopShown = i;
      line.mark(i, items[i], 'compare');
      yield v.frame(
        14,
        `${show(items[i])} starts at ${items[i][0]} > ${q}, so it can't contain ${q}, and neither can any interval after it. Stop adding.`,
      );
    }

    while (heap.length > 0 && heap[0].end < q) {
      const top = heap[0];
      tree.mark(redraw()[0], 'bad');
      line.mark(top.row, items[top.row], 'bad');
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        19,
        `The top, ${show(items[top.row])}, ended at ${top.end} < ${q}. It can't contain ${q}, and every query still to come is at least ${q}, so it is useless from now on. Remove it.`,
        insight ? 'insight' : undefined,
      );
      poll(heap);
      redraw();
      line.keep(top.row, items[top.row], 'done');
    }

    if (heap.length === 0) {
      answer[k] = -1;
      ans.set(k, -1).mark(k, 'bad');
      if (c >= 0) grid?.set(row, c, -1).keep(row, c, 'bad');
      yield v.frame(21, `The heap is empty, so no interval contains ${q}: answer[${k}] = -1.`);
    } else {
      const top = heap[0];
      answer[k] = top.size;
      const ids = redraw();
      tree.mark(ids[0], 'found');
      line.mark(top.row, items[top.row], 'found');
      ans.set(k, top.size).mark(k, 'found');
      if (c >= 0) grid?.set(row, c, top.size).keep(row, c, 'found');
      const staleAt = lazyShown ? -1 : heap.findIndex((x) => x.end < q);
      const stale = staleAt >= 0 ? heap[staleAt] : undefined;
      if (stale) {
        lazyShown = true;
        tree.mark(ids[staleAt], 'bad');
        line.mark(stale.row, items[stale.row], 'bad');
      }
      yield v.frame(
        21,
        `The top, ${show(items[top.row])}, started at or before ${q} and ends at ${top.end} ≥ ${q}, so it contains ${q}, and no candidate is smaller: answer[${k}] = ${top.size}.${
          stale ? ` ${show(items[stale.row])} deeper in the heap has ended too, but it only matters once it reaches the top.` : ''
        }`,
      );
    }
    qs.keep(k, 'done');
  }

  qs.pointer('k', null);
  grid?.pointer('q', null);
  yield v.frame(23, m === 1 ? 'The query is answered.' : `All ${m} queries are answered, each at its original index.`);
  return answer;
};

export default trace;
