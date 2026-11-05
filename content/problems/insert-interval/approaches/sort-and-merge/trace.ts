import type { GridHandle, Mark, TraceFn } from '@viz';

type Interval = [number, number];

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 10_000_000;
const frameBudget = (cells: number) => Math.max(20, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));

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
  const n = intervals.length;
  const added: Interval = [newInterval[0], newInterval[1]];
  const all: Interval[] = intervals.map(([s, e]) => [s, e]);
  const arr = v.array('all', all.map(show));
  const ax = n + 1 <= 14 ? axis([...all.flat(), ...added]) : null;
  const cols = ax?.cols ?? [];
  const grid = ax
    ? v.grid(
        ax.compressed ? 'timeline  (only the endpoints get a column)' : 'timeline',
        Array.from({ length: n + 2 }, () => cols.map(() => '')),
        { rowLabels: [...Array.from({ length: n + 1 }, (_, k) => String(k)), 'merged'], colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const out = v.array('merged', []);
  const row = n + 1;
  const merged: Interval[] = [];
  let budget = frameBudget(2 * (n + 1) + (grid ? (n + 2) * cols.length : 0));
  const live = () => budget-- > 0;

  all.forEach((iv, k) => line.paint(k, [iv]));
  yield v.frame(
    3,
    n === 0
      ? 'Copy the list of intervals into all. It is empty.'
      : `Copy the ${plural(n, 'interval')} into a new list, all. They are already sorted by start and never overlap.`,
  );

  all.push(added);
  arr.push(show(added)).mark(n, 'active');
  line.paint(n, [added]);
  line.mark(n, added, 'active');
  yield v.frame(
    4,
    n === 0
      ? `Append the new interval ${show(added)}. It is the only one.`
      : `Append the new interval ${show(added)} at the end, as if nothing were known about the order. From here on the code treats all ${n + 1} intervals like any unsorted list.`,
  );

  const target = all.findIndex((iv) => iv[0] > added[0]);
  const place = target === -1 ? n : target;
  if (n > 0) {
    arr.range(0, n - 1).mark(n, place === n ? 'found' : 'bad');
    yield v.frame(
      5,
      place === n
        ? `Sort by start. Java's sort first walks the list to find runs that are already in order. Here the whole list is one run, because ${show(added)} starts no earlier than every other interval, so nothing moves.`
        : `Sort by start. Java's sort first walks the list to find runs that are already in order: the first ${plural(n, 'interval')} form one run, and only ${show(added)} breaks it.`,
    );
  }
  all.sort((a, b) => a[0] - b[0]);
  arr.setAll(all.map(show)).range(null);
  all.forEach((iv, k) => line.paint(k, [iv]));
  if (n > 0 && place !== n) {
    arr.mark(place, 'found');
    line.mark(place, added, 'found');
    yield v.frame(
      5,
      `Then it searches the run for the new interval's place and moves it to index ${place}, right after every interval that starts at or before ${added[0]}. Spotting the run is the only reason this is cheap: a general sort costs O(n log n), about 3.3·10⁶ comparisons for 2·10⁵ shuffled intervals.`,
    );
  }

  const paintMerged = () => {
    line.paint(row, merged);
    for (const g of merged) line.keep(row, g, 'found');
  };

  for (let k = 0; k <= n; k++) {
    const iv = all[k];
    const [s, e] = iv;
    const last = merged[merged.length - 1];
    const before = last ? last[1] : 0;
    const opens = !last || last[1] < s;
    if (opens) {
      merged.push([s, e]);
      out.push(show(iv));
    } else {
      last[1] = Math.max(last[1], e);
      out.set(merged.length - 1, show(last));
    }
    if (!live()) continue;

    if (grid) {
      paintMerged();
      line.keep(k, iv, 'done');
    }
    arr.keep(k, 'done').pointer('interval', k).mark(k, 'active');
    line.mark(k, iv, 'active');
    if (!last) {
      out.mark(0, 'found');
      yield v.frame(10, `Nothing is merged yet, so ${show(iv)} opens the first group.`);
    } else if (opens) {
      out.mark(merged.length - 2, 'compare').mark(merged.length - 1, 'found');
      yield v.frame(10, `${show(iv)} starts at ${s}, after the last group ${show(last)} ends at ${last[1]}. There is a gap, so it opens a new group.`);
    } else {
      out.mark(merged.length - 1, 'active');
      line.mark(row, last, 'active');
      yield v.frame(
        12,
        `${show(iv)} starts at ${s}, no later than the last group's end ${before}, so they overlap. The group's end becomes max(${before}, ${e}) = ${last[1]}: ${show(last)}.`,
      );
    }
  }

  arr.pointer('interval', null);
  yield v.frame(
    15,
    `${budget < 0 ? 'The animation skipped some steps. ' : ''}${plural(merged.length, 'group')}: ${merged.length <= 6 ? merged.map(show).join(', ') : `${show(merged[0])} … ${show(merged[merged.length - 1])}`}. The answer is right, but the code paid for an extra copy of the list and a sort to rediscover an order the input already had. The best approach walks the sorted list once and never sorts.`,
  );
  return merged.map(([s, e]) => [s, e]);
};

export default trace;
