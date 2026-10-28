import type { GridHandle, Mark, TraceFn } from '@viz';

type Interval = [number, number];
interface Item {
  name: string;
  iv: Interval;
}
interface Entry {
  end: number;
  room: number;
}

const show = ([s, e]: Interval) => `[${s},${e}]`;
const letter = (k: number) => (k < 26 ? String.fromCharCode(65 + k) : String(k));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function offer(heap: Entry[], x: Entry): number {
  let k = heap.length;
  heap.push(x);
  while (k > 0) {
    const parent = (k - 1) >>> 1;
    if (x.end >= heap[parent].end) break;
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
    if (child + 1 < n && heap[child].end > heap[child + 1].end) child++;
    if (x.end <= heap[child].end) break;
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
  const sorted = [...items].sort((a, b) => a.iv[0] - b.iv[0]);
  const dry: Entry[] = [];
  for (const it of sorted) {
    if (dry.length > 0 && dry[0].end <= it.iv[0]) poll(dry);
    offer(dry, { end: it.iv[1], room: 0 });
  }
  const total = dry.length;

  const arr = v.array('meetings', items.map(text));
  const ax = n <= 12 && total <= 8 ? axis(intervals.flat()) : null;
  const cols = ax?.cols ?? [];
  const grid = ax
    ? v.grid(
        ax.compressed ? 'rooms over time  (each column lasts until the next label)' : 'rooms over time  (column t is the time from t to t + 1)',
        Array.from({ length: total + 1 }, () => cols.map(() => '')),
        { rowLabels: ['next', ...Array.from({ length: total }, (_, r) => `room ${r + 1}`)], colLabels: cols.map(String) },
      )
    : null;
  const line = timeline(grid, cols);
  const tree = v.tree('ends  (min-heap: when each room in use becomes free)');
  const rooms: Item[][] = [];
  const heap: Entry[] = [];

  const placeIn = (r: number, it: Item) => {
    rooms[r - 1].push(it);
    line.paint(r, rooms[r - 1]);
    for (const m of rooms[r - 1]) line.keep(r, m.iv, 'done');
    line.keep(r, it.iv, 'found');
    line.mark(r, it.iv, 'active');
  };
  const push = (entry: Entry) => {
    const at = offer(heap, entry);
    const ids = tree.setLevelOrder(heap.map((x) => x.end));
    tree.mark(ids[at], 'active');
  };

  yield v.frame(
    2,
    `${plural(n, 'meeting')}. Each column is one unit of time, and each row below "next" is a room that can hold one meeting at a time.`,
  );

  arr.setAll(sorted.map(text));
  yield v.frame(3, 'Sort by start, so rooms are handed out in the order the meetings begin, like a receptionist would.');

  yield v.frame(4, 'The heap will hold, for every room in use, the time it becomes free. The earliest of those times is always on top.');

  let labelled = false;
  let peakAt = sorted[0].iv[0];
  for (let k = 0; k < n; k++) {
    const it = sorted[k];
    const [s, e] = it.iv;
    arr.pointer('meeting', k).mark(k, 'active');
    arr.keep(k, 'done');
    line.paint(0, [it]);
    line.mark(0, it.iv, 'active');
    line.now(s);

    if (heap.length === 0) {
      rooms.push([]);
      placeIn(1, it);
      push({ end: e, room: 1 });
      yield v.frame(9, `${text(it)} starts at ${s}. No room is open yet, so open room 1 and push its end time ${e}.`);
      continue;
    }

    const top = heap[0];
    const ids = tree.setLevelOrder(heap.map((x) => x.end));
    tree.mark(ids[0], 'compare');
    const busy = rooms[top.room - 1];
    line.mark(top.room, busy[busy.length - 1].iv, 'compare');
    yield v.frame(
      6,
      `${text(it)} starts at ${s}. The room that becomes free first is room ${top.room}, at ${top.end}: the top of the heap.`,
    );

    if (top.end <= s) {
      poll(heap);
      tree.setLevelOrder(heap.map((x) => x.end));
      placeIn(top.room, it);
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        7,
        `${top.end} ≤ ${s}: room ${top.room} is ${top.end === s ? 'free exactly when' : 'already free when'} ${it.name} starts, so ${it.name} takes it. Remove ${top.end} from the heap.`,
        insight ? 'insight' : undefined,
      );
      line.mark(0, it.iv, 'active');
      line.mark(top.room, it.iv, 'active');
      push({ end: e, room: top.room });
      yield v.frame(9, `Room ${top.room} is now busy until ${e}, so push ${e}. The number of rooms stays ${heap.length}.`);
      continue;
    }

    rooms.push([]);
    const r = rooms.length;
    peakAt = s;
    placeIn(r, it);
    push({ end: e, room: r });
    yield v.frame(
      9,
      `${top.end} > ${s}: even the room that becomes free first is still busy, so every room is. Open room ${r} and push ${e}.`,
    );
  }

  arr.pointer('meeting', null);
  line.paint(0, []);
  line.now(null);
  yield v.frame(
    11,
    total === 1
      ? 'The heap holds one end time: a single room was enough for every meeting.'
      : `The heap holds ${total} end times, one per room ever opened. Fewer rooms can't work: when room ${total} was opened at time ${peakAt}, ${total === 2 ? 'the other room was' : `all ${total - 1} other rooms were`} busy, so ${total} meetings were running at once.`,
  );
  return heap.length;
};

export default trace;
