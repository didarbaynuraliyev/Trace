import type { Frame, GridHandle, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  n: number;
  board: string[][];
  grid: GridHandle;
  vars: VarsHandle;
  found: MapHandle;
  calls: SeqHandle;
  result: string[][];
  checks: number;
  cells: number;
  frames: number;
}

interface Scan {
  read: [number, number][];
  hit: [number, number] | null;
  line: number;
  where: string;
}

const at = (r: number, c: number) => `(${r}, ${c})`;

function scan(ctx: Ctx, row: number, col: number): Scan {
  const { n, board } = ctx;
  const read: [number, number][] = [];
  for (let r = 0; r < row; r++) {
    read.push([r, col]);
    if (board[r][col] === 'Q') return { read, hit: [r, col], line: 35, where: `the column scan` };
  }
  for (let r = row - 1, c = col - 1; r >= 0 && c >= 0; r--, c--) {
    read.push([r, c]);
    if (board[r][c] === 'Q') return { read, hit: [r, c], line: 40, where: 'the ↖ diagonal scan' };
  }
  for (let r = row - 1, c = col + 1; r >= 0 && c < n; r--, c++) {
    read.push([r, c]);
    if (board[r][c] === 'Q') return { read, hit: [r, c], line: 45, where: 'the ↗ diagonal scan' };
  }
  return { read, hit: null, line: 48, where: '' };
}

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const board = Array.from({ length: n }, () => Array.from({ length: n }, () => '.'));
  const labels = Array.from({ length: n }, (_, i) => String(i));
  const ctx: Ctx = {
    v,
    n,
    board,
    grid: v.grid('board', board, { rowLabels: labels, colLabels: labels }),
    vars: v.vars(),
    found: v.map('result'),
    calls: v.stack('call stack'),
    result: [],
    checks: 0,
    cells: 0,
    frames: 0,
  };
  ctx.vars.set('squares checked', 0).set('cells scanned', 0);
  yield* show(
    ctx,
    8,
    'The same row-by-row search, but with no sets. To test a square, scan the board above it: its column and both diagonals.',
  );
  yield* place(ctx, 0);
  ctx.grid.pointer('try', null);
  ctx.vars.mark('cells scanned', 'active');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const outcome = ctx.result.length
    ? `found ${ctx.result.length} board${ctx.result.length === 1 ? '' : 's'}`
    : `found no board: ${n} queens cannot share a ${n} × ${n} board`;
  yield v.frame(
    9,
    `${skipped}The search ${outcome}. Its ${ctx.checks} checks read ${ctx.cells} cells, where three set lookups per check would have answered each one in O(1).`,
  );
  return ctx.result;
};

function* place(ctx: Ctx, row: number): Generator<Frame, void, void> {
  const { n, board, grid, vars, calls } = ctx;
  calls.push(`place(row=${row})`);
  if (row === n) {
    const rows = board.map((line) => line.join(''));
    ctx.result.push(rows);
    const k = ctx.result.length - 1;
    ctx.found.set(k, rows).mark(k, 'found');
    grid.pointer('try', null);
    yield* show(ctx, 19, `row = ${n}: every row holds a queen and none attack each other. Record the board as ${n} strings.`);
    calls.pop();
    return;
  }

  let placed = 0;
  for (let col = 0; col < n; col++) {
    const result = scan(ctx, row, col);
    ctx.checks++;
    ctx.cells += result.read.length;
    grid.pointer('try', row, col);
    for (const [r, c] of result.read) grid.mark(r, c, 'compare');
    vars.set('squares checked', ctx.checks).set('cells scanned', ctx.cells).mark('cells scanned', 'active');
    const cost = `${result.read.length} cell${result.read.length === 1 ? '' : 's'}`;
    if (result.hit) {
      const [hr, hc] = result.hit;
      grid.mark(row, col, 'bad').mark(hr, hc, 'bad');
      yield* show(ctx, result.line, `${at(row, col)} is attacked: ${result.where} reached the queen at ${at(hr, hc)} after reading ${cost}. Skip it.`);
      continue;
    }

    placed++;
    board[row][col] = 'Q';
    grid.set(row, col, 'Q').keep(row, col, 'found').mark(row, col, 'active');
    const then = row + 1 < n ? `then move to row ${row + 1}` : 'which fills the last row';
    yield* show(
      ctx,
      26,
      row === 0
        ? `${at(row, col)} is safe: row 0 has nothing above it, so the scans read 0 cells. Place a queen, ${then}.`
        : `${at(row, col)} is safe: the scans read ${cost} and found no queen. Place a queen, ${then}.`,
    );
    yield* place(ctx, row + 1);

    board[row][col] = '.';
    grid.set(row, col, '.').keep(row, col, null).pointer('try', row, col).mark(row, col, 'active');
    const next = col + 1 < n
      ? `then try column ${col + 1}`
      : row > 0
        ? `and since it was the last column, go back to row ${row - 1}`
        : 'and since it was the last column, the search is over';
    yield* show(ctx, 28, `Every board with a queen at ${at(row, col)} has been explored. Remove it, ${next}.`);
  }
  if (!placed) {
    grid.pointer('try', null);
    yield* show(
      ctx,
      22,
      `Every square in row ${row} is attacked: dead end. Return, so the queen in row ${row - 1} moves to its next column.`,
    );
  }
  calls.pop();
}

export default trace;
