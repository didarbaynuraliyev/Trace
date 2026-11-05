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
    paint(row: number, it: Item) {
      cols.forEach((t, c) => grid?.set(row, c, it.iv[0] <= t && t < it.iv[1] ? it.name : ''));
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
        Array.from({ length: n }, () => cols.map(() => '')),
        { rowLabels: items.map((_, k) => String(k)), colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const vars = v.vars();
  let budget = frameBudget(n + n * cols.length);
  const live = () => budget-- > 0;
  let checks = 0;

  if (n === 0) {
    yield v.frame(3, 'There are no meetings at all, so there is no pair that could clash.');
    yield v.frame(10, 'Return true.');
    return true;
  }

  items.forEach((it, k) => line.paint(k, it));
  vars.set('pair checks', 0);
  yield v.frame(
    3,
    `${plural(n, 'meeting')} in the given order, one per row. Without sorting, a meeting that clashes with meeting i can be anywhere in the list, so compare meeting i with every meeting after it.`,
  );

  let explained = false;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = items[i];
      const b = items[j];
      const [as, ae] = a.iv;
      const [bs, be] = b.iv;
      checks++;
      vars.set('pair checks', checks);
      const clash = as < be && bs < ae;
      if (clash) {
        const both: Interval = [Math.max(as, bs), Math.min(ae, be)];
        arr.pointer('i', i).pointer('j', j).keep([i, j], 'bad');
        line.keep(i, both, 'bad');
        line.keep(j, both, 'bad');
        line.mark(i, a.iv, 'active');
        line.mark(j, b.iv, 'compare');
        vars.mark('pair checks', 'active');
        yield v.frame(
          5,
          `${text(a)} and ${text(b)}: each starts before the other is over (${as} < ${be} and ${bs} < ${ae}), so both run between ${both[0]} and ${both[1]}.`,
        );
        yield v.frame(
          6,
          `One clash is enough: return false. ${budget < 0 ? 'The animation skipped some checks, but the counter is exact. ' : ''}That took ${plural(checks, 'pair check')}.`,
        );
        return false;
      }
      if (!live()) continue;
      arr.pointer('i', i).pointer('j', j).mark(i, 'active').mark(j, 'compare');
      line.mark(i, a.iv, 'active');
      line.mark(j, b.iv, 'compare');
      vars.mark('pair checks', 'active');
      const first = ae <= bs ? a : b;
      const second = first === a ? b : a;
      let note = `${first.name} is over at ${first.iv[1]}${first.iv[1] === second.iv[0] ? `, exactly when ${second.name} starts` : `, before ${second.name} starts at ${second.iv[0]}`}. No clash.`;
      if (j === n - 1 && i === 0 && n >= 3 && !explained) {
        explained = true;
        note += ` Meeting 0 is cleared after ${plural(n - 1, 'check')}, and every later meeting starts its own round: n·(n − 1)/2 checks in total.`;
      }
      yield v.frame(5, note);
    }
  }

  arr.pointer('i', null).pointer('j', null);
  arr.keep(
    items.map((_, k) => k),
    'found',
  );
  vars.mark('pair checks', 'active');
  yield v.frame(
    10,
    `${budget < 0 ? 'The animation skipped some checks, but the counter is exact. ' : ''}No pair clashes, so return true. That took ${plural(checks, 'pair check')} for ${plural(n, 'meeting')}. With 2·10⁵ meetings and no clash, it is about 2·10¹⁰, where sorting first needs one check per neighbour.`,
  );
  return true;
};

export default trace;
