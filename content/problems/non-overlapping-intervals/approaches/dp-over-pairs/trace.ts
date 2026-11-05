import type { GridHandle, Mark, TraceFn } from '@viz';

type Interval = [number, number];
interface Item {
  name: string;
  iv: Interval;
}

const FRAME_BUDGET = 1500;
const CELL_BUDGET = 40_000_000;
const frameBudget = (cells: number) => Math.max(200, Math.min(FRAME_BUDGET, Math.floor(CELL_BUDGET / Math.max(1, cells))));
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
        Array.from({ length: n }, () => cols.map(() => '')),
        { rowLabels: items.map((_, k) => String(k)), colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const kept = v.array('kept[i]  (most intervals kept with interval i last)', items.map(() => null));
  const vars = v.vars();
  let budget = frameBudget(2 * n + (n + 1) * cols.length);
  const live = () => budget-- > 0;
  let checks = 0;

  items.forEach((it, k) => line.paint(k, [it]));
  vars.set('pair checks', 0).set('most', 0);
  yield v.frame(
    2,
    `${plural(n, 'interval')}. Removing the fewest is the same as keeping the most that don't conflict. This version counts that maximum with a DP that compares every pair.`,
  );

  items.sort((a, b) => a.iv[0] - b.iv[0]);
  arr.setAll(items.map(text));
  items.forEach((it, k) => line.paint(k, [it]));
  yield v.frame(
    3,
    "Sort by start. Intervals that don't conflict follow each other in time, so in any set you keep, the one kept right before interval i comes earlier in this list.",
  );

  const best: number[] = new Array<number>(n).fill(0);
  let most = 0;
  let explained = false;
  for (let i = 0; i < n; i++) {
    const cur = items[i];
    const si = cur.iv[0];
    best[i] = 1;
    kept.set(i, 1);
    if (live()) {
      arr.pointer('i', i).pointer('j', null).mark(i, 'active');
      kept.mark(i, 'active');
      line.mark(i, cur.iv, 'active');
      yield v.frame(
        8,
        i === 0
          ? `kept[0] = 1: ${cur.name} on its own. It comes first in the list, so no interval can be kept before it.`
          : `kept[${i}] = 1 to begin with: ${cur.name} on its own. Now try to place ${cur.name} right after each earlier interval j.`,
      );
    }

    for (let j = 0; j < i; j++) {
      const prev = items[j];
      const ej = prev.iv[1];
      const fits = ej <= si;
      const before = best[i];
      checks++;
      if (fits) best[i] = Math.max(best[i], best[j] + 1);
      kept.set(i, best[i]);
      vars.set('pair checks', checks);
      if (!live()) continue;
      vars.mark('pair checks', 'active');
      arr.pointer('i', i).pointer('j', j).mark(i, 'active').mark(j, fits ? 'compare' : 'bad');
      kept.mark(i, 'active').mark(j, fits ? 'compare' : 'bad');
      line.mark(i, cur.iv, 'active');
      line.mark(j, prev.iv, fits ? 'compare' : 'bad');
      let note: string;
      if (!fits) {
        note = `${prev.name} ends at ${ej} > ${si}, where ${cur.name} starts: they conflict, so ${cur.name} can't come right after ${prev.name}.`;
      } else if (best[j] + 1 > before) {
        note = `${prev.name} ends at ${ej} ≤ ${si}, so ${cur.name} can follow it: kept[${j}] + 1 = ${best[j] + 1} beats ${before}, so kept[${i}] = ${best[i]}.`;
      } else {
        note = `${prev.name} ends at ${ej} ≤ ${si}, so ${cur.name} could follow it, but kept[${j}] + 1 = ${best[j] + 1} is no better than ${before}.`;
      }
      yield v.frame(fits ? 11 : 10, note);
    }

    most = Math.max(most, best[i]);
    vars.set('most', most);
    kept.keep(i, 'done');
    if (live()) {
      arr.pointer('j', null).mark(i, 'active');
      kept.mark(i, 'active');
      vars.mark('most', 'active');
      let note = `kept[${i}] = ${best[i]}, so most = ${most}.`;
      if (i >= 2 && !explained) {
        explained = true;
        note += ` Interval ${i} needed ${i} checks, one per earlier interval, and the next one needs ${i + 1}: all n together need n·(n − 1)/2.`;
      }
      yield v.frame(14, note);
    }
  }

  arr.pointer('i', null).pointer('j', null);
  kept.keep(
    best.flatMap((b, k) => (b === most ? [k] : [])),
    'found',
  );
  vars.mark('pair checks', 'active').mark('most', 'found');
  yield v.frame(
    16,
    `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}At most ${plural(most, 'interval')} can stay, so remove ${n} − ${most} = ${n - most}. That took ${plural(checks, 'pair check')}. With 10⁵ intervals the DP needs about 5·10⁹, while the greedy needs one pass after the sort.`,
  );
  return n - most;
};

export default trace;
