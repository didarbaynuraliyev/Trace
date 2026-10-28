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

const trace: TraceFn<{ intervals: number[][] }> = function* ({ intervals }, v) {
  const n = intervals.length;
  const items: Interval[] = intervals.map(([s, e]) => [s, e]);
  const arr = v.array('intervals', items.map(show));
  const ax = n <= 14 ? axis(items.flat()) : null;
  const cols = ax?.cols ?? [];
  const grid = ax
    ? v.grid(
        ax.compressed ? 'timeline  (only the endpoints get a column)' : 'timeline',
        Array.from({ length: n + 1 }, () => cols.map(() => '')),
        { rowLabels: [...items.map((_, k) => String(k)), 'merged'], colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const out = v.array('merged', []);
  const row = n;
  const merged: Interval[] = [];

  items.forEach((iv, k) => line.paint(k, [iv]));
  yield v.frame(
    2,
    `${plural(n, 'interval')}, one per row. Two intervals overlap when some column is covered by both, and sharing a single endpoint already counts.`,
  );

  items.sort((a, b) => a[0] - b[0]);
  arr.setAll(items.map(show));
  items.forEach((iv, k) => line.paint(k, [iv]));
  yield v.frame(
    3,
    'Sort by start. The rows now form a staircase: anything that can join a group comes right after it, so one pass from left to right is enough.',
  );

  const paintMerged = () => {
    line.paint(row, merged);
    for (const g of merged) line.keep(row, g, 'found');
  };

  let labelled = false;
  for (let k = 0; k < n; k++) {
    const iv = items[k];
    const [s, e] = iv;
    const last = merged[merged.length - 1];
    arr.pointer('interval', k).mark(k, 'active');
    line.mark(k, iv, 'active');

    if (!last) {
      merged.push([s, e]);
      out.push(show(iv)).mark(0, 'found');
      paintMerged();
      line.keep(k, iv, 'done');
      arr.keep(k, 'done');
      yield v.frame(8, `Nothing is merged yet, so ${show(iv)} opens the first group.`);
      continue;
    }

    out.mark(merged.length - 1, 'compare');
    line.mark(row, last, 'compare');
    if (last[1] < s) {
      yield v.frame(7, `${show(iv)} starts at ${s}, after the last group ${show(last)} ends at ${last[1]}. There is a gap, so they don't overlap.`);
      merged.push([s, e]);
      out.push(show(iv)).mark(merged.length - 1, 'found');
      paintMerged();
      line.mark(k, iv, 'active');
      line.keep(k, iv, 'done');
      arr.keep(k, 'done');
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        8,
        `Every later interval starts at ${s} or later, so none can reach back to ${show(last)}: that group is final. ${show(iv)} opens a new group.`,
        insight ? 'insight' : undefined,
      );
      continue;
    }

    yield v.frame(7, `${show(iv)} starts at ${s}, no later than the last group's end ${last[1]}, so they overlap.`);
    const before = last[1];
    last[1] = Math.max(last[1], e);
    out.set(merged.length - 1, show(last)).mark(merged.length - 1, 'active');
    paintMerged();
    line.mark(row, last, 'active');
    line.keep(k, iv, 'done');
    arr.keep(k, 'done');
    yield v.frame(
      10,
      e > before
        ? `It reaches further, so the group's end grows to max(${before}, ${e}) = ${e}. The group is now ${show(last)}.`
        : `It ends at ${e}, inside the group, so the end stays max(${before}, ${e}) = ${before}. Using max keeps a short interval from shrinking the group.`,
    );
  }

  arr.pointer('interval', null);
  yield v.frame(
    13,
    merged.length === 1
      ? `Everything joined one group: ${show(merged[0])}.`
      : `${plural(merged.length, 'group')} remain. They were opened from left to right, so they are already sorted by start.`,
  );
  return merged.map(([s, e]) => [s, e]);
};

export default trace;
