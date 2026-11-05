import type { Frame, TraceFn, Viz } from '@viz';

type Cell = [number, number];

const LIMIT = 1500;
const STEPS: Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));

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

function visitOrder(grid: number[][], r: number, c: number): Cell[] {
  const seen = grid.map((row) => row.map(() => false));
  const order: Cell[] = [];
  const area = (x: number, y: number): void => {
    if (x < 0 || x >= grid.length || y < 0 || y >= grid[0].length || grid[x][y] !== 1 || seen[x][y]) return;
    seen[x][y] = true;
    order.push([x, y]);
    for (const [dx, dy] of STEPS) area(x + dx, y + dy);
  };
  area(r, c);
  return order;
}

function* run({ grid }: { grid: number[][] }, v: Viz): Generator<Frame, number, void> {
  const rows = grid.length;
  const cols = grid[0].length;
  const board = v.grid('grid', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (grid[r][c] === 0) board.keep(r, c, 'muted');
  }
  const owner: (string | null)[][] = grid.map((row) => row.map(() => null));
  let best = 0;
  let bestCells: Cell[] = [];
  let searches = 0;
  let visited = 0;
  let land = 0;
  vars.set('best', 0).set('searches', 0).set('cells visited', 0);
  yield v.frame(
    3,
    "Water is faded. The grid is never changed here. Instead, every land cell starts its own search with a brand-new seen array and measures the island around it.",
  );

  let explainedRepeat = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1) continue;
      land++;
      searches++;
      const order = visitOrder(grid, r, c);
      const size = order.length;
      visited += size;
      const first = owner[r][c];
      const previous = best;
      best = Math.max(best, size);

      if (first !== null) {
        for (const [a, b] of order) board.mark(a, b, 'bad');
        board.pointer('scan', r, c).mark(r, c, 'active');
        vars.set('searches', searches).set('cells visited', visited).mark('cells visited', 'bad');
        yield v.frame(
          8,
          explainedRepeat
            ? `${at(r, c)}: another fresh seen array, another walk over the same ${size} cell${size === 1 ? '' : 's'}. area returns ${size} again, best stays ${best}.`
            : `${at(r, c)} is land too, so it also gets a fresh seen array. Nothing remembers that ${first} already measured this island, so area${at(r, c)} walks the same ${size} cells again (red) and returns ${size}. best stays ${best}.`,
        );
        explainedRepeat = true;
        continue;
      }

      board.pointer('scan', r, c).mark(r, c, 'active');
      vars.set('searches', searches);
      yield v.frame(7, `${at(r, c)} is land. Allocate a new seen array of ${rows * cols} cells, all false, and call area${at(r, c)}.`);
      for (let i = 0; i < order.length; i++) {
        const [a, b] = order[i];
        owner[a][b] = at(r, c);
        board.keep(a, b, 'compare').mark(a, b, 'active');
        vars.set('cells visited', visited - size + i + 1).mark('cells visited', 'active');
        yield v.frame(
          19,
          i === 0
            ? `area${at(a, b)}: land and not seen yet, so mark it seen and count it. Then it calls itself below, above, right and left.`
            : `area${at(a, b)}: land and not seen yet, so mark it seen. This search has now counted ${i + 1} cells.`,
        );
      }
      if (size > previous) {
        for (const [a, b] of bestCells) board.keep(a, b, 'done');
        for (const [a, b] of order) board.keep(a, b, 'found');
        bestCells = order;
      } else {
        for (const [a, b] of order) board.keep(a, b, 'done');
      }
      vars.set('best', best).mark('best', 'active');
      yield v.frame(
        8,
        size > previous
          ? `No unseen land is left around it, so area${at(r, c)} returns ${size}. That beats ${previous}, so best = ${size}.`
          : `No unseen land is left around it, so area${at(r, c)} returns ${size}, which does not beat best = ${best}.`,
      );
    }
  }

  board.pointer('scan', null);
  vars.mark('best', 'found').mark('cells visited', land > 0 ? 'bad' : 'found');
  yield v.frame(
    12,
    land === 0
      ? 'No cell is land, so no search ever starts and the largest area is 0.'
      : `best = ${best}. ${searches} searches visited ${visited} cells to measure ${land} land cells: an island of k cells is measured k times, k² visits in all. Sinking would have visited each cell once.`,
  );
  return best;
}

const trace: TraceFn<{ grid: number[][] }> = (input, v) => capped(run(input, v));

export default trace;
