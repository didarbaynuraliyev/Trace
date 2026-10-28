import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  grid: number[][];
}

interface Cell {
  e: number;
  r: number;
  c: number;
}

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function offer(heap: Cell[], x: Cell) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const parent = (i - 1) >>> 1;
    if (x.e >= heap[parent].e) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = x;
}

function poll(heap: Cell[]): Cell {
  const top = heap[0];
  const x = heap.pop()!;
  const size = heap.length;
  if (size === 0) return top;
  let i = 0;
  const half = size >>> 1;
  while (i < half) {
    let child = 2 * i + 1;
    const right = child + 1;
    if (right < size && heap[child].e > heap[right].e) child = right;
    if (x.e <= heap[child].e) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
  return top;
}

const MOVES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function* run({ grid }: Input, v: Viz): Generator<Frame, number, void> {
  const n = grid.length;
  const labels = Array.from({ length: n }, (_, i) => String(i));
  const board = v.grid('elevation', grid, { rowLabels: labels, colLabels: labels });
  const tree = v.tree('min-heap of frontier squares  (by elevation)');
  const vars = v.vars();
  const heap: Cell[] = [];
  const seen = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const draw = () => tree.setLevelOrder(heap.map((x) => x.e));
  let labelled = false;
  let explained = false;

  offer(heap, { e: grid[0][0], r: 0, c: 0 });
  seen[0][0] = true;
  draw();
  board.keep(0, 0, 'compare').pointer('goal', n - 1, n - 1);
  vars.set('time', 0);
  yield v.frame(
    7,
    `Explore from the top-left square. The frontier holds squares next to the explored area, keyed by elevation, and the lowest one is always the next square the rising water opens up.`,
  );

  let time = 0;
  for (;;) {
    const { e, r, c } = poll(heap);
    draw();
    const before = time;
    time = Math.max(time, e);
    board.keep(r, c, 'done').mark(r, c, 'active').pointer('you', r, c);
    vars.set('time', time).mark('time', e > before ? 'active' : 'found');
    const free = e <= before && !(r === 0 && c === 0);
    const insight: boolean = !labelled && free;
    labelled ||= insight;
    let note: string;
    if (r === 0 && c === 0) {
      note = e === 0 ? `The start square has elevation 0, so you can move from time 0` : `The start square has elevation ${e}: you can't move anywhere before time ${e}`;
    } else if (free) {
      note = `(${r}, ${c}) has elevation ${e}, already under water at time ${before}. Swim there for free: time stays ${time}.`;
    } else if (!explained) {
      explained = true;
      note = `The lowest frontier square is (${r}, ${c}) at elevation ${e}. Every other way out of the explored area is higher, so wait until time ${e} and swim there.`;
    } else {
      note = `The lowest frontier square is (${r}, ${c}) at elevation ${e}: the water has to rise to ${e}`;
    }
    yield v.frame(12, note, insight ? 'insight' : undefined);

    if (r === n - 1 && c === n - 1) {
      board.mark(r, c, 'found').pointer('goal', null);
      vars.mark('time', 'found');
      yield v.frame(16, `You reached the bottom-right square. The highest elevation you had to cross was ${time}, so the answer is ${time}.`);
      return time;
    }

    const added: number[] = [];
    for (const [dr, dc] of MOVES) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < n && nc >= 0 && nc < n && !seen[nr][nc]) {
        seen[nr][nc] = true;
        offer(heap, { e: grid[nr][nc], r: nr, c: nc });
        board.keep(nr, nc, 'compare').mark(nr, nc, 'active');
        added.push(grid[nr][nc]);
      }
    }
    if (added.length > 0) {
      const ids = draw();
      heap.forEach((x, i) => {
        if (added.includes(x.e)) tree.mark(ids[i], 'active');
      });
      yield v.frame(
        23,
        `${added.length === 1 ? 'Neighbour' : 'Neighbours'} ${added.join(', ')} of (${r}, ${c}) ${added.length === 1 ? 'joins' : 'join'} the frontier${r === 0 && c === 0 ? '. The heap keeps the lowest frontier square on top.' : ''}`,
      );
    }
  }
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
