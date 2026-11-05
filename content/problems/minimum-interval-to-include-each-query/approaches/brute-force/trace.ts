import type { GridHandle, Mark, TraceFn } from '@viz';

type Interval = [number, number];

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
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
    paint(row: number, iv: Interval) {
      cols.forEach((t, c) => grid?.set(row, c, iv[0] <= t && t <= iv[1] ? glyph(t, iv) : ''));
    },
    mark(row: number, iv: Interval, mark: Mark) {
      for (const c of span(iv)) grid?.mark(row, c, mark);
    },
  };
}

const trace: TraceFn<{ intervals: number[][]; queries: number[] }> = function* ({ intervals, queries }, v) {
  const n = intervals.length;
  const m = queries.length;
  const items: Interval[] = intervals.map(([s, e]): Interval => [s, e]);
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
  const ans = v.array('answer', queries.map(() => null));
  const vars = v.vars();
  const answer: number[] = new Array<number>(m).fill(0);
  const colOf = (q: number) => cols.indexOf(q);
  let budget = frameBudget(2 * m + (n + 1) * cols.length);
  const live = () => budget-- > 0;
  let checks = 0;
  let misses = 0;

  items.forEach((iv, r) => line.paint(r, iv));
  for (const q of queries) if (colOf(q) >= 0) grid?.set(row, colOf(q), '?');
  vars.set('checks', 0).set('misses', 0);
  yield v.frame(
    3,
    `${plural(n, 'interval')} in the given order, one per row, and ${m} ${m === 1 ? 'query' : 'queries'}, marked ? in the bottom row. Answer each query on its own by reading every interval.`,
  );

  let explained = false;
  for (let k = 0; k < m; k++) {
    const q = queries[k];
    const c = colOf(q);
    let best = -1;
    vars.set('q', q).set('best', -1);
    qs.pointer('k', k);
    if (c >= 0) grid?.pointer('q', row, c);
    if (live()) {
      qs.mark(k, 'active');
      if (c >= 0) grid?.mark(row, c, 'active');
      yield v.frame(
        6,
        k === 0
          ? `queries[0] = ${q}. best = -1 means no interval containing ${q} has been found yet.`
          : `queries[${k}] = ${q}. Start over with best = -1: nothing learned for earlier queries is reused.`,
      );
    }

    for (let r = 0; r < n; r++) {
      const iv = items[r];
      const [lo, hi] = iv;
      const inside = lo <= q && q <= hi;
      const size = hi - lo + 1;
      const before = best;
      const better = inside && (best === -1 || size < best);
      checks++;
      if (!inside) misses++;
      if (better) best = size;
      vars.set('checks', checks).set('misses', misses).set('best', best);
      if (!live()) continue;
      qs.mark(k, 'active');
      if (c >= 0) grid?.mark(row, c, 'active');
      line.mark(r, iv, better ? 'found' : inside ? 'compare' : 'bad');
      vars.mark('checks', 'active');
      let note: string;
      if (!inside) {
        vars.mark('misses', 'bad');
        note = `${show(iv)} ${q < lo ? `starts at ${lo} > ${q}` : `ends at ${hi} < ${q}`}, so it doesn't contain ${q}. A wasted check.`;
        if (!explained && k > 0) {
          explained = true;
          note += ' Every query reads every interval again from scratch, whether or not it could contain the query.';
        }
      } else if (better) {
        vars.mark('best', 'found');
        note = `${show(iv)} contains ${q} and has size ${hi} − ${lo} + 1 = ${size}${before === -1 ? ', the first one found' : `, smaller than ${before}`}: best = ${size}.`;
      } else {
        note = `${show(iv)} contains ${q}, but its size ${size} is not smaller than best = ${best}.`;
      }
      yield v.frame(!inside ? 8 : better ? 11 : 10, note);
    }

    answer[k] = best;
    ans.set(k, best).keep(k, best === -1 ? 'bad' : 'found');
    qs.keep(k, 'done');
    if (c >= 0) grid?.set(row, c, best).keep(row, c, best === -1 ? 'bad' : 'found');
    if (live()) {
      ans.mark(k, 'active');
      yield v.frame(
        15,
        best === -1
          ? `No interval contains ${q}: answer[${k}] = -1.`
          : `The smallest interval containing ${q} has size ${best}: answer[${k}] = ${best}.`,
      );
    }
  }

  qs.pointer('k', null);
  grid?.pointer('q', null);
  vars.mark('checks', 'active').mark('misses', 'bad');
  yield v.frame(
    17,
    `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}All ${plural(m, 'answer')} are in place after ${n} × ${m} = ${checks} checks, ${misses} of them on intervals that didn't contain the query. With 10⁵ intervals and 10⁵ queries that is 10¹⁰ checks; the sorted sweep pushes and pops each interval at most once.`,
  );
  return answer;
};

export default trace;
