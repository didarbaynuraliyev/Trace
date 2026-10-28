import type { GridHandle, Mark, TraceFn } from '@viz';

type Interval = [number, number];

const show = ([s, e]: Interval) => `[${s},${e}]`;
const glyph = (t: number, [s, e]: Interval) => (s === e ? '[ ]' : t === s ? '[' : t === e ? ']' : '━');
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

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
    paint(row: number, items: Interval[]) {
      cols.forEach((t, c) => {
        const hit = items.find(([s, e]) => s <= t && t <= e);
        grid?.set(row, c, hit ? glyph(t, hit) : '').keep(row, c, null);
      });
    },
    keep(row: number, iv: Interval, mark: Mark | null) {
      for (const c of span(iv)) grid?.keep(row, c, mark);
    },
    mark(row: number, iv: Interval, mark: Mark) {
      for (const c of span(iv)) grid?.mark(row, c, mark);
    },
  };
}

const trace: TraceFn<{ intervals: number[][]; newInterval: number[] }> = function* ({ intervals, newInterval }, v) {
  const items: Interval[] = intervals.map(([s, e]) => [s, e]);
  const n = items.length;
  const arr = v.array('intervals', items.map(show));
  const ax = axis([...items.flat(), newInterval[0], newInterval[1]]);
  const cols = ax?.cols ?? [];
  const grid = ax
    ? v.grid(
        ax.compressed ? 'timeline  (only the endpoints get a column)' : 'timeline',
        [0, 1, 2].map(() => cols.map(() => '')),
        { rowLabels: ['intervals', 'new', 'result'], colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const vars = v.vars();
  const out = v.array('result', []);
  const result: Interval[] = [];

  const addResult = (iv: Interval) => {
    result.push(iv);
    out.push(show(iv)).mark(result.length - 1, 'found');
    line.paint(2, result);
    for (const r of result) line.keep(2, r, 'found');
    line.mark(2, iv, 'active');
  };

  let start = newInterval[0];
  let end = newInterval[1];
  line.paint(0, items);
  line.paint(1, [[start, end]]);
  vars.set('start', start).set('end', end);
  yield v.frame(
    5,
    n === 0
      ? `The list is empty. The new interval ${show([start, end])} has its own row.`
      : `The ${plural(n, 'interval')} in the list are sorted and never overlap, so they fit in one row. The new interval ${show([start, end])} has its own row and may grow as it meets its neighbours.`,
  );

  let i = 0;
  while (i < n && items[i][1] < start) {
    const iv = items[i];
    arr.pointer('i', i).mark(i, 'active');
    line.mark(0, iv, 'active');
    line.mark(1, [start, end], 'compare');
    addResult(iv);
    line.keep(0, iv, 'done');
    arr.keep(i, 'done');
    yield v.frame(8, `${show(iv)} ends at ${iv[1]}, before the new interval starts at ${start}. It lies entirely to the left, so copy it unchanged.`);
    i++;
  }

  if (i < n) {
    arr.pointer('i', i).mark(i, 'active');
    line.mark(0, items[i], 'active');
    line.mark(1, [start, end], 'compare');
    yield v.frame(
      7,
      items[i][1] === start
        ? `${show(items[i])} ends at ${start}, exactly where the new interval starts. Touching counts as overlapping, so copying stops here.`
        : `${show(items[i])} ends at ${items[i][1]}, which is not before ${start}, so it doesn't lie entirely to the left. Copying stops, and the next loop decides whether it overlaps.`,
    );
  }

  let absorbed = 0;
  while (i < n && items[i][0] <= end) {
    const iv = items[i];
    arr.pointer('i', i).mark(i, 'active');
    line.mark(0, iv, 'active');
    line.mark(1, [start, end], 'compare');
    yield v.frame(
      11,
      `${show(iv)} starts at ${iv[0]}, no later than the new interval's end ${end}, and it doesn't end before ${start}. The two share at least one point.`,
    );
    const [ps, pe] = [start, end];
    start = Math.min(start, iv[0]);
    end = Math.max(end, iv[1]);
    vars.set('start', start).set('end', end);
    if (start !== ps) vars.mark('start', 'active');
    if (end !== pe) vars.mark('end', 'active');
    line.paint(1, [[start, end]]);
    line.mark(1, [start, end], 'active');
    line.keep(0, iv, 'done');
    arr.keep(i, 'done');
    yield v.frame(
      13,
      `Swallow it: start = min(${ps}, ${iv[0]}) = ${start} and end = max(${pe}, ${iv[1]}) = ${end}. The new interval is now ${show([start, end])}.`,
      absorbed === 0 ? 'insight' : undefined,
    );
    absorbed++;
    i++;
  }

  if (i < n) {
    arr.pointer('i', i).mark(i, 'active');
    line.mark(0, items[i], 'active');
    line.mark(1, [start, end], 'compare');
    yield v.frame(
      11,
      `${show(items[i])} starts at ${items[i][0]}, after the new interval ends at ${end}. It and everything after it lie to the right.`,
    );
  }

  addResult([start, end]);
  line.mark(1, [start, end], 'found');
  yield v.frame(
    16,
    absorbed === 0
      ? `Add the new interval ${show([start, end])}. It overlapped nothing, so it goes in exactly here, between the left and the right part.`
      : `Add the grown interval ${show([start, end])}, which took the place of the ${plural(absorbed, 'interval')} it swallowed.`,
  );

  while (i < n) {
    const iv = items[i];
    arr.pointer('i', i).mark(i, 'active');
    line.mark(0, iv, 'active');
    addResult(iv);
    line.keep(0, iv, 'done');
    arr.keep(i, 'done');
    yield v.frame(18, `${show(iv)} lies to the right, so copy it unchanged.`);
    i++;
  }

  arr.pointer('i', null);
  yield v.frame(21, `Done in one pass: the intervals on the left, the new one, then the intervals on the right. The result is still sorted and has no overlaps.`);
  return result.map(([s, e]) => [s, e]);
};

export default trace;
