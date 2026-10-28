import type { Frame, GridHandle, TraceFn, Viz } from '@viz';

type Cell = [number, number];

interface Search {
  grid: number[][];
  original: number[][];
  board: GridHandle;
  calls: ReturnType<Viz['stack']>;
  v: Viz;
  island: Cell[];
  explained: Set<string>;
  labelled: boolean;
}

const STEPS: [number, number, number, string][] = [
  [1, 0, 20, 'below'],
  [-1, 0, 21, 'above'],
  [0, 1, 22, 'to the right'],
  [0, -1, 23, 'to the left'],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const call = (r: number, c: number, size?: number) => (size === undefined ? `area${at(r, c)}` : `area${at(r, c)}  size ${size}`);

function* emptyCall(s: Search, r: number, c: number): Generator<Frame, number, void> {
  const off = r < 0 || r >= s.grid.length || c < 0 || c >= s.grid[0].length;
  const kind = off ? 'off' : s.original[r][c] === 1 ? 'sunk' : 'water';
  if (s.explained.has(kind)) return 0;
  s.explained.add(kind);
  s.calls.push(call(r, c));
  if (!off) s.board.mark(r, c, 'bad');
  const note =
    kind === 'off'
      ? `area${at(r, c)} is outside the grid, so it returns 0 right away`
      : kind === 'water'
        ? `${at(r, c)} is water, so area${at(r, c)} returns 0`
        : `${at(r, c)} is land, but it was already sunk by this search, so it reads 0 and returns 0. Sinking is what stops the search from going round in circles and counting a cell twice.`;
  yield s.v.frame(16, note);
  s.calls.pop();
  return 0;
}

function* area(s: Search, r: number, c: number, outermost: boolean): Generator<Frame, number, void> {
  const inside = r >= 0 && r < s.grid.length && c >= 0 && c < s.grid[0].length;
  if (!inside || s.grid[r][c] !== 1) return yield* emptyCall(s, r, c);

  s.grid[r][c] = 0;
  s.island.push([r, c]);
  s.calls.push(call(r, c, 1));
  s.board.set(r, c, 0).keep(r, c, 'compare').pointer('cell', r, c).mark(r, c, 'active');
  yield s.v.frame(19, `area${at(r, c)} is on land: sink it to 0 so nothing counts it again, and start with size = 1 for this cell`);

  let size = 1;
  for (const [dr, dc, line, where] of STEPS) {
    const got = yield* area(s, r + dr, c + dc, false);
    if (got === 0) continue;
    size += got;
    s.calls.pop();
    s.calls.push(call(r, c, size));
    s.board.pointer('cell', r, c).mark(r, c, 'active');
    yield s.v.frame(line, `Back in area${at(r, c)}: the land ${where} reported ${got}, so size = ${size - got} + ${got} = ${size}`);
  }

  s.board.pointer('cell', r, c).mark(r, c, 'active');
  const insight = outermost && !s.labelled;
  if (insight) s.labelled = true;
  yield s.v.frame(
    24,
    outermost
      ? `All four directions are done. area${at(r, c)} returns ${size}: every cell of this island has reported in`
      : `All four directions of ${at(r, c)} are done, so area${at(r, c)} returns ${size} to its caller`,
    insight ? 'insight' : undefined,
  );
  s.calls.pop();
  return size;
}

const trace: TraceFn<{ grid: number[][] }> = function* ({ grid }, v) {
  const rows = grid.length;
  const cols = grid[0].length;
  const original = grid.map((row) => [...row]);
  const board = v.grid('grid', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const calls = v.stack('call stack');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (grid[r][c] === 0) board.keep(r, c, 'muted');
  }
  const s: Search = { grid, original, board, calls, v, island: [], explained: new Set(), labelled: false };
  let best = 0;
  let bestCells: Cell[] = [];
  vars.set('best', 0);
  yield v.frame(3, 'Water is faded. Scan the grid: any land the scan still sees is the first cell of an island that has not been measured yet.');

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1) continue;
      board.pointer('scan', r, c).mark(r, c, 'active');
      yield v.frame(7, `The scan reaches unmeasured land at ${at(r, c)}. area${at(r, c)} will sink the whole island and return how many cells it had.`);
      s.island = [];
      const size = yield* area(s, r, c, true);
      board.pointer('cell', null);
      const previous = best;
      best = Math.max(best, size);
      vars.set('best', best).mark('best', 'active');
      if (size > previous) {
        for (const [a, b] of bestCells) board.keep(a, b, 'done');
        for (const [a, b] of s.island) board.keep(a, b, 'found');
        bestCells = s.island;
        yield v.frame(7, `This island has area ${size}, more than the previous best of ${previous}, so best = ${size}`);
      } else {
        for (const [a, b] of s.island) board.keep(a, b, 'done');
        yield v.frame(7, `This island has area ${size}, which does not beat best = ${best}`);
      }
    }
  }

  board.pointer('scan', null);
  vars.mark('best', 'found');
  yield v.frame(11, best > 0 ? `Every cell has been scanned. The largest island, in green, has area ${best}.` : 'The scan found no land at all, so the largest area is 0');
  return best;
};

export default trace;
