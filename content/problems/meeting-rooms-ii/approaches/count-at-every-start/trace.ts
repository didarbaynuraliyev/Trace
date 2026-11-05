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
    mark(row: number, iv: Interval, mark: Mark) {
      for (const c of span(iv)) grid?.mark(row, c, mark);
    },
    now(t: number | null) {
      const c = t === null ? -1 : cols.indexOf(t);
      grid?.pointer('now', c < 0 ? null : 0, c);
    },
  };
}

const trace: TraceFn<{ intervals: number[][] }> = function* ({ intervals }, v) {
  const n = intervals.length;
  const items: Item[] = intervals.map(([s, e], k) => ({ name: letter(k), iv: [s, e] }));
  const text = (it: Item) => `${it.name} ${show(it.iv)}`;
  const arr = v.array('meetings', items.map(text));
  const ax = n <= 12 ? axis(intervals.flat()) : null;
  const cols = ax?.cols ?? [];
  const grid = ax
    ? v.grid(
        ax.compressed ? 'timeline  (each column lasts until the next label)' : 'timeline  (column t is the time from t to t + 1)',
        Array.from({ length: n }, () => cols.map(() => '')),
        { rowLabels: items.map((it) => it.name), colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const vars = v.vars();
  let budget = frameBudget(n + n * cols.length);
  const live = () => budget-- > 0;
  let checks = 0;
  let rooms = 0;

  items.forEach((it, k) => line.paint(k, it));
  vars.set('running', 0).set('rooms', 0).set('checks', 0);
  yield v.frame(
    3,
    `${plural(n, 'meeting')}, one per row. The rooms needed equal the most meetings running at the same moment, and that peak always begins at some meeting's start. So count the meetings running at every start.`,
  );

  for (let k = 0; k < n; k++) {
    const meeting = items[k];
    const s = meeting.iv[0];
    let running = 0;
    vars.set('running', 0);
    line.now(s);
    if (live()) {
      arr.pointer('meeting', k).pointer('other', null).mark(k, 'active');
      line.mark(k, meeting.iv, 'active');
      yield v.frame(5, `${text(meeting)} starts at ${s}. Count the meetings that are running at time ${s}, checking all ${n} of them.`);
    }

    for (let j = 0; j < n; j++) {
      const other = items[j];
      const [os, oe] = other.iv;
      const on = os <= s && s < oe;
      checks++;
      if (on) running++;
      vars.set('running', running).set('checks', checks);
      if (!live()) continue;
      arr.pointer('meeting', k).pointer('other', j).mark(k, 'active').mark(j, on ? 'found' : 'compare');
      line.mark(k, meeting.iv, 'active');
      line.mark(j, other.iv, on ? 'found' : 'compare');
      vars.mark('checks', 'active');
      if (on) vars.mark('running', 'found');
      let note: string;
      if (j === k) note = `${meeting.name} itself starts at ${s}, so it is running: running = ${running}.`;
      else if (on) note = `${other.name} started at ${os} ≤ ${s} and runs until ${oe} > ${s}: running = ${running}.`;
      else if (os > s) note = `${other.name} starts at ${os} > ${s}: it hasn't started yet.`;
      else note = `${other.name} is over at ${oe} ≤ ${s}: its room is free again.`;
      yield v.frame(on ? 8 : 7, note);
    }

    const before = rooms;
    rooms = Math.max(rooms, running);
    vars.set('rooms', rooms);
    if (live()) {
      arr.pointer('other', null).mark(k, 'active');
      vars.mark('rooms', 'active');
      let note =
        running > before
          ? `${plural(running, 'meeting')} ${running === 1 ? 'runs' : 'run'} at time ${s}, more than at any start so far: rooms = ${rooms}.`
          : `${plural(running, 'meeting')} ${running === 1 ? 'runs' : 'run'} at time ${s}, no more than before: rooms stays ${rooms}.`;
      if (k === 0 && n > 1) note += ` The next start checks all ${n} meetings again from scratch.`;
      yield v.frame(11, note);
    }
  }

  arr.pointer('meeting', null).pointer('other', null);
  line.now(null);
  vars.mark('rooms', 'found').mark('checks', 'active');
  yield v.frame(
    13,
    `${budget < 0 ? 'The animation skipped some steps, but the counters are exact. ' : ''}At the busiest start, ${plural(rooms, 'meeting')} ${rooms === 1 ? 'was' : 'were'} running, so return rooms = ${rooms}. That took ${n} × ${n} = ${checks} checks. With 2·10⁵ meetings it is 4·10¹⁰, where the heap handles each meeting once after sorting.`,
  );
  return rooms;
};

export default trace;
