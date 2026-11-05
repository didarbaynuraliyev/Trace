import type { Frame, TraceFn, Viz } from '@viz';

type Cell = [number, number];

const LIMIT = 1500;
const DIRECTIONS: Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const listOf = (cells: Cell[]) => cells.map(([r, c]) => at(r, c)).join(', ');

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

function* run({ grid }: { grid: number[][] }, v: Viz): Generator<Frame, number, void> {
  const rows = grid.length;
  const cols = grid[0].length;
  const board = v.grid('grid', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const queue = v.queue('queue  (sunk land not counted yet)');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (grid[r][c] === 0) board.keep(r, c, 'muted');
  }
  let best = 0;
  let bestCells: Cell[] = [];
  vars.set('size', 0).set('best', 0);
  yield v.frame(
    7,
    'Water is faded. Scan the grid: land the scan still sees is the first cell of an island nobody has measured. A queue and a counter will measure it, with no recursion.',
  );

  let explainedCount = false;
  let explainedSink = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1) continue;
      grid[r][c] = 0;
      const pending: Cell[] = [[r, c]];
      const island: Cell[] = [];
      queue.push(at(r, c));
      board.pointer('scan', r, c).set(r, c, 0).keep(r, c, 'compare').mark(r, c, 'active');
      vars.set('size', 0).mark('size', 'active');
      yield v.frame(
        15,
        `${at(r, c)} is unmeasured land. Sink it to 0 at once, queue it, and start a new count at size = 0.`,
      );

      let size = 0;
      while (pending.length > 0) {
        const [cr, cc] = pending.shift()!;
        queue.shift();
        size++;
        island.push([cr, cc]);
        const fresh = DIRECTIONS.map(([dr, dc]): Cell => [cr + dr, cc + dc]).filter(
          ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1,
        );
        board.pointer('cell', cr, cc).mark(cr, cc, 'active');
        vars.set('size', size).mark('size', 'active');
        yield v.frame(
          19,
          explainedCount
            ? `Take ${at(cr, cc)} from the queue: size = ${size}`
            : `Take ${at(cr, cc)} from the queue and count it: size = ${size}. Each cell is counted when it leaves the queue, so the counter ends at the island's area.`,
        );
        explainedCount = true;
        if (fresh.length === 0) continue;
        for (const [nr, nc] of fresh) {
          grid[nr][nc] = 0;
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
          board.set(nr, nc, 0).keep(nr, nc, 'compare').mark(nr, nc, 'compare');
        }
        board.pointer('cell', cr, cc).mark(cr, cc, 'active');
        yield v.frame(
          24,
          explainedSink
            ? `${listOf(fresh)} ${fresh.length === 1 ? 'is' : 'are'} land next to ${at(cr, cc)}: sink and queue`
            : `${listOf(fresh)} ${fresh.length === 1 ? 'shares an edge' : 'share an edge'} with ${at(cr, cc)}, so ${fresh.length === 1 ? 'it belongs' : 'they belong'} to this island. Sink ${fresh.length === 1 ? 'it' : 'them'} now, as ${fresh.length === 1 ? 'it is' : 'they are'} queued, so no cell is queued or counted twice.`,
        );
        explainedSink = true;
      }

      board.pointer('cell', null);
      const previous = best;
      best = Math.max(best, size);
      vars.set('best', best).mark('best', 'active');
      if (size > previous) {
        for (const [a, b] of bestCells) board.keep(a, b, 'done');
        for (const [a, b] of island) board.keep(a, b, 'found');
        bestCells = island;
      } else {
        for (const [a, b] of island) board.keep(a, b, 'done');
      }
      yield v.frame(
        29,
        size > previous
          ? `The queue is empty, so the whole island is sunk and counted: area ${size}, more than ${previous}, so best = ${size}`
          : `The queue is empty: this island has area ${size}, which does not beat best = ${best}`,
      );
    }
  }

  board.pointer('scan', null);
  vars.mark('best', 'found');
  yield v.frame(
    32,
    best > 0
      ? `Every cell has been scanned. The largest island, in green, has area ${best}. The same answer as the recursive DFS, with a queue in place of the call stack.`
      : 'The scan found no land at all, so the largest area is 0.',
  );
  return best;
}

const trace: TraceFn<{ grid: number[][] }> = (input, v) => capped(run(input, v));

export default trace;
