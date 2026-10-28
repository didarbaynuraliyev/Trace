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
  const arr = v.array('meetings', items.map(text));
  const ax = n <= 14 ? axis(intervals.flat()) : null;
  const cols = ax?.cols ?? [];
  const grid = ax
    ? v.grid(
        ax.compressed ? 'timeline  (each column lasts until the next label)' : 'timeline  (column t is the time from t to t + 1)',
        Array.from({ length: n + 1 }, () => cols.map(() => '')),
        { rowLabels: [...items.map((_, k) => String(k)), 'calendar'], colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const row = n;

  if (n === 0) {
    yield v.frame(2, 'There are no meetings at all, so nothing can clash.');
    yield v.frame(9, 'Return true.');
    return true;
  }

  items.forEach((it, k) => line.paint(k, [it]));
  yield v.frame(
    2,
    `${plural(n, 'meeting')}, one per row. Each column is one unit of time, so two meetings clash exactly when they cover the same column. Back to back meetings never do.`,
  );

  items.sort((a, b) => a.iv[0] - b.iv[0]);
  arr.setAll(items.map(text));
  items.forEach((it, k) => line.paint(k, [it]));
  const calendar: Item[] = [items[0]];
  line.paint(row, calendar);
  line.keep(row, items[0].iv, 'found');
  line.keep(0, items[0].iv, 'found');
  arr.keep(0, 'found');
  yield v.frame(
    3,
    `Sort by start, the way a calendar is read. The first meeting, ${items[0].name}, goes straight into your calendar.`,
  );

  const insightAt = Math.min(2, n - 1);
  let labelled = false;
  for (let i = 1; i < n; i++) {
    const cur = items[i];
    const prev = items[i - 1];
    const [s, e] = cur.iv;
    const pe = prev.iv[1];
    arr.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
    line.mark(i, cur.iv, 'active');
    line.mark(i - 1, prev.iv, 'compare');

    if (s < pe) {
      const clash: Interval = [s, Math.min(e, pe)];
      line.keep(i, clash, 'bad');
      line.keep(i - 1, clash, 'bad');
      line.keep(row, clash, 'bad');
      arr.keep(i, 'bad');
      yield v.frame(
        5,
        `${cur.name} starts at ${s}, but ${prev.name} is still running until ${pe}. Between ${s} and ${Math.min(e, pe)} both are on, and one person can't be in two meetings.`,
        labelled ? undefined : 'insight',
      );
      yield v.frame(6, 'One clash is enough: return false.');
      return false;
    }

    calendar.push(cur);
    line.paint(row, calendar);
    for (const it of calendar) line.keep(row, it.iv, 'found');
    line.mark(row, cur.iv, 'active');
    line.keep(i, cur.iv, 'found');
    arr.keep(i, 'found');
    const why =
      i >= 2
        ? ` Every meeting before ${prev.name} was over when ${prev.name} began, so ${prev.name} is the only one that could still be running.`
        : '';
    const insight: boolean = !labelled && i === insightAt;
    labelled ||= insight;
    yield v.frame(
      5,
      s === pe
        ? `${cur.name} starts at ${s}, exactly when ${prev.name} is over. Back to back is fine.${why}`
        : `${cur.name} starts at ${s}, after ${prev.name} is over at ${pe}. No clash.${why}`,
      insight ? 'insight' : undefined,
    );
  }

  arr.pointer('i', null);
  yield v.frame(9, 'Every meeting starts once the previous one is over, so you can attend all of them. Return true.');
  return true;
};

export default trace;
