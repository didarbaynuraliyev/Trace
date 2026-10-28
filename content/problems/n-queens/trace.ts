import type { Frame, GridHandle, MapHandle, SeqHandle, SetHandle, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  n: number;
  board: string[][];
  grid: GridHandle;
  cols: SetHandle;
  diags: SetHandle;
  antis: SetHandle;
  found: MapHandle;
  calls: SeqHandle;
  colSet: Set<number>;
  diagSet: Set<number>;
  antiSet: Set<number>;
  queens: [number, number][];
  result: string[][];
  frames: number;
  labelled: boolean;
}

interface Conflict {
  set: SetHandle;
  value: number;
  queen: [number, number];
  note: string;
}

const at = (r: number, c: number) => `(${r}, ${c})`;

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

function conflict(ctx: Ctx, row: number, col: number): Conflict | null {
  const find = (test: (r: number, c: number) => boolean) => ctx.queens.find(([r, c]) => test(r, c))!;
  if (ctx.colSet.has(col)) {
    const queen = find((_, c) => c === col);
    return { set: ctx.cols, value: col, queen, note: `column ${col} already has the queen at ${at(...queen)}` };
  }
  if (ctx.diagSet.has(row - col)) {
    const queen = find((r, c) => r - c === row - col);
    return {
      set: ctx.diags,
      value: row - col,
      queen,
      note: `row − col = ${row - col}, the same ↘ diagonal as the queen at ${at(...queen)}`,
    };
  }
  if (ctx.antiSet.has(row + col)) {
    const queen = find((r, c) => r + c === row + col);
    return {
      set: ctx.antis,
      value: row + col,
      queen,
      note: `row + col = ${row + col}, the same ↙ diagonal as the queen at ${at(...queen)}`,
    };
  }
  return null;
}

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const board = Array.from({ length: n }, () => Array.from({ length: n }, () => '.'));
  const labels = Array.from({ length: n }, (_, i) => String(i));
  const ctx: Ctx = {
    v,
    n,
    board,
    grid: v.grid('board', board, { rowLabels: labels, colLabels: labels }),
    cols: v.set('cols'),
    diags: v.set('diagonals  (row − col)'),
    antis: v.set('anti-diagonals  (row + col)'),
    found: v.map('result'),
    calls: v.stack('call stack'),
    colSet: new Set(),
    diagSet: new Set(),
    antiSet: new Set(),
    queens: [],
    result: [],
    frames: 0,
    labelled: false,
  };
  yield* show(
    ctx,
    8,
    `Every row needs exactly one queen, so place them row by row. Three sets remember which columns and diagonals are already attacked.`,
  );
  yield* place(ctx, 0);
  ctx.grid.pointer('try', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps, which repeat the same pattern. ' : '';
  const summary = ctx.result.length
    ? `The search tried every safe square in every row and found ${ctx.result.length} board${ctx.result.length === 1 ? '' : 's'}.`
    : `The search ran out of options in every branch: ${n} queens cannot share a ${n} × ${n} board peacefully.`;
  yield v.frame(9, skipped + summary);
  return ctx.result;
};

function* place(ctx: Ctx, row: number): Generator<Frame, void, void> {
  const { n, board, grid, calls } = ctx;
  calls.push(`place(row=${row})`);
  if (row === n) {
    const rows = board.map((line) => line.join(''));
    ctx.result.push(rows);
    const k = ctx.result.length - 1;
    ctx.found.set(k, rows).mark(k, 'found');
    grid.pointer('try', null);
    yield* show(ctx, 20, `row = ${n}: every row holds a queen and none attack each other. Record the board as ${n} strings.`);
    calls.pop();
    return;
  }

  let placed = 0;
  for (let col = 0; col < n; col++) {
    grid.pointer('try', row, col);
    const hit = conflict(ctx, row, col);
    if (hit) {
      grid.mark(row, col, 'bad').mark(hit.queen[0], hit.queen[1], 'compare');
      hit.set.mark(hit.value, 'bad');
      yield* show(ctx, 25, `${at(row, col)} is attacked: ${hit.note}. Skip it.`);
      continue;
    }

    placed++;
    board[row][col] = 'Q';
    grid.set(row, col, 'Q').keep(row, col, 'found');
    ctx.colSet.add(col);
    ctx.diagSet.add(row - col);
    ctx.antiSet.add(row + col);
    ctx.cols.add(col).mark(col, 'active');
    ctx.diags.add(row - col).mark(row - col, 'active');
    ctx.antis.add(row + col).mark(row + col, 'active');
    ctx.queens.push([row, col]);
    const then = row + 1 < n ? `then move to row ${row + 1}` : 'which fills the last row';
    yield* show(
      ctx,
      30,
      `${at(row, col)} is safe: column ${col}, diagonal ${row - col} and anti-diagonal ${row + col} are all free. Place a queen and record all three, ${then}.`,
    );
    yield* place(ctx, row + 1);

    board[row][col] = '.';
    grid.set(row, col, '.').keep(row, col, null).pointer('try', row, col).mark(row, col, 'active');
    ctx.colSet.delete(col);
    ctx.diagSet.delete(row - col);
    ctx.antiSet.delete(row + col);
    ctx.cols.delete(col);
    ctx.diags.delete(row - col);
    ctx.antis.delete(row + col);
    ctx.queens.pop();
    const next = col + 1 < n
      ? `then try column ${col + 1}`
      : row > 0
        ? `and since it was the last column, go back to row ${row - 1}`
        : 'and since it was the last column, the search is over';
    yield* show(
      ctx,
      35,
      `Every board with a queen at ${at(row, col)} has been explored. Remove it and free its column and diagonals, ${next}.`,
    );
  }
  if (!placed) {
    grid.pointer('try', null);
    const label = ctx.labelled ? undefined : 'insight';
    ctx.labelled = true;
    yield* show(
      ctx,
      23,
      `Every square in row ${row} is attacked: dead end. Return, so the queen in row ${row - 1} moves to its next column.`,
      label,
    );
  }
  calls.pop();
}

export default trace;
