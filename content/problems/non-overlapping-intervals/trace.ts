import type { GridHandle, Mark, TraceFn } from '@viz';

type Interval = [number, number];
interface Item {
  name: string;
  iv: Interval;
}

const show = ([s, e]: Interval) => `[${s},${e}]`;
const letter = (k: number) => (k < 26 ? String.fromCharCode(65 + k) : String(k));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function axis(points: number[]): { cols: number[]; compressed: boolean } | null {
  if (points.length === 0) return null;
  let lo = points[0];
  let hi = points[0];
  for (const p of points) {
    lo = Math.min(lo, p);
    hi = Math.max(hi, p);
  }
  if (hi - lo <= 20) return { cols: Array.from({ length: hi - lo }, (_, k) => lo + k), compressed: false };
  const cuts = [...new Set(points)].sort((a, b) => a - b).slice(0, -1);
  return cuts.length <= 20 ? { cols: cuts, compressed: true } : null;
}

function timeline(grid: GridHandle | null, cols: number[]) {
  const span = ([s, e]: Interval) => cols.flatMap((t, c) => (s <= t && t < e ? [c] : []));
  return {
    paint(row: number, items: Item[]) {
      cols.forEach((t, c) => {
        const hit = items.find(({ iv: [s, e] }) => s <= t && t < e);
        grid?.set(row, c, hit ? hit.name : '').keep(row, c, null);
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
  const items: Item[] = intervals.map(([s, e], k) => ({ name: letter(k), iv: [s, e] }));
  const text = (it: Item) => `${it.name} ${show(it.iv)}`;
  const arr = v.array('intervals', items.map(text));
  const ax = n <= 14 ? axis(intervals.flat()) : null;
  const cols = ax?.cols ?? [];
  const grid = ax
    ? v.grid(
        ax.compressed ? 'timeline  (each column lasts until the next label)' : 'timeline  (column t is the time from t to t + 1)',
        Array.from({ length: n + 1 }, () => cols.map(() => '')),
        { rowLabels: [...items.map((_, k) => String(k)), 'kept'], colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const vars = v.vars();
  const row = n;

  items.forEach((it, k) => line.paint(k, [it]));
  vars.set('lastEnd', '−∞').set('removed', 0);
  yield v.frame(
    2,
    `${plural(n, 'interval')}. Each column is one unit of time, so two intervals conflict exactly when they share a column. Intervals that only meet at an endpoint never do.`,
  );

  items.sort((a, b) => a.iv[1] - b.iv[1]);
  arr.setAll(items.map(text));
  items.forEach((it, k) => line.paint(k, [it]));
  yield v.frame(
    3,
    'Sort by end. Whenever two intervals conflict, the one that ends first leaves more room for the rest, so that is the order to try them in.',
  );

  const kept: Item[] = [];
  let removed = 0;
  let lastEnd = -Infinity;
  let labelled = false;
  for (let k = 0; k < n; k++) {
    const it = items[k];
    const [s, e] = it.iv;
    const last = kept[kept.length - 1];
    arr.pointer('interval', k).mark(k, 'active');
    line.mark(k, it.iv, 'active');
    vars.mark('lastEnd', 'compare');
    if (last) line.mark(row, last.iv, 'compare');
    yield v.frame(
      7,
      last
        ? `Next by end: ${text(it)}. It may stay only if it starts at or after lastEnd = ${lastEnd}, where ${last.name} ends.`
        : `Next by end: ${text(it)}. Nothing is kept yet, so lastEnd is −∞ and anything fits.`,
    );

    if (s >= lastEnd) {
      lastEnd = e;
      kept.push(it);
      line.paint(row, kept);
      for (const kk of kept) line.keep(row, kk.iv, 'found');
      line.mark(row, it.iv, 'active');
      line.keep(k, it.iv, 'found');
      arr.keep(k, 'found');
      vars.set('lastEnd', e).mark('lastEnd', 'active');
      yield v.frame(
        8,
        !last
          ? `Keep ${it.name}. It ends first of all, at ${e}, so no other first choice could leave more room.`
          : s === last.iv[1]
            ? `${it.name} starts at ${s}, exactly where ${last.name} ends. Meeting at an endpoint is no conflict, so keep it and move lastEnd to ${e}.`
            : `${it.name} starts at ${s}, after ${last.name} ends at ${last.iv[1]}. It fits, so keep it and move lastEnd to ${e}.`,
      );
      continue;
    }

    removed++;
    vars.set('removed', removed).mark('removed', 'bad');
    line.mark(k, it.iv, 'bad');
    line.mark(row, last.iv, 'compare');
    line.keep(k, it.iv, 'bad');
    arr.keep(k, 'bad');
    const insight = !labelled;
    labelled = true;
    yield v.frame(
      10,
      `${it.name} starts at ${s}, before ${last.name} ends at ${lastEnd}, so they conflict and one must go. ${last.name} ends ${lastEnd === e ? 'at the same time' : 'earlier'}, so keeping it leaves at least as much room for everything after: remove ${it.name}.`,
      insight ? 'insight' : undefined,
    );
  }

  arr.pointer('interval', null);
  yield v.frame(
    13,
    removed === 0
      ? 'No interval had to go: they all fit next to each other.'
      : `${plural(removed, 'interval')} removed. The ${kept.length} kept ones (${kept.map((it) => it.name).join(', ')}) share no column, and no larger set could.`,
  );
  return removed;
};

export default trace;
