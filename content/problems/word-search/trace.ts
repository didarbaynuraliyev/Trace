import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  board: string[][];
  original: string[][];
  word: string;
  grid: GridHandle;
  letters: ArrayHandle;
  path: ArrayHandle;
  calls: SeqHandle;
  frames: number;
  labelled: boolean;
}

type Dir = 'start' | 'down' | 'up' | 'right' | 'left';

const at = (r: number, c: number) => `(${r}, ${c})`;

function* show(ctx: Ctx, line: number, note: string, label?: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note, label);
}

function plain(board: string[][], word: string, r: number, c: number, index: number): boolean {
  if (index === word.length) return true;
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) return false;
  if (board[r][c] !== word[index]) return false;
  const saved = board[r][c];
  board[r][c] = '#';
  const found =
    plain(board, word, r + 1, c, index + 1) ||
    plain(board, word, r - 1, c, index + 1) ||
    plain(board, word, r, c + 1, index + 1) ||
    plain(board, word, r, c - 1, index + 1);
  board[r][c] = saved;
  return found;
}

const trace: TraceFn<{ board: string[][]; word: string }> = function* ({ board, word }, v) {
  const labels = (k: number) => Array.from({ length: k }, (_, i) => String(i));
  const ctx: Ctx = {
    v,
    board,
    original: board.map((row) => [...row]),
    word,
    grid: v.grid('board', board, { rowLabels: labels(board.length), colLabels: labels(board[0].length) }),
    letters: v.array('word', word.split(''), { style: 'chars' }),
    path: v.array('path', []),
    calls: v.stack('call stack'),
    frames: 0,
    labelled: false,
  };
  yield* show(ctx, 3, `Any cell could be where "${word}" begins, so try each one as a starting point, row by row.`);
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      if (yield* search(ctx, r, c, 0, 'start')) {
        ctx.grid.pointer('cell', null);
        ctx.letters.pointer('index', null);
        const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
        yield v.frame(6, `${skipped}A path starting at ${at(r, c)} spells "${word}", so return true.`);
        return true;
      }
    }
  }
  ctx.grid.pointer('cell', null);
  ctx.letters.pointer('index', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
  yield v.frame(10, `${skipped}No starting cell leads to a full path, so return false.`);
  return false;
};

function* search(ctx: Ctx, r: number, c: number, index: number, dir: Dir): Generator<Frame, boolean, void> {
  if (ctx.frames >= LIMIT) return plain(ctx.board, ctx.word, r, c, index);
  const { board, word, grid, letters, path, calls } = ctx;
  const where = dir === 'start' ? `Start at ${at(r, c)}` : `Step ${dir} to ${at(r, c)}`;
  calls.push(`search(${r}, ${c}, ${index})`);

  if (index === word.length) {
    grid.pointer('cell', null);
    letters.pointer('index', null);
    yield* show(ctx, 15, `index = ${index} equals the word length: all ${word.length} letters are matched along the path. Return true.`);
    calls.pop();
    return true;
  }
  letters.pointer('index', index);
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) {
    grid.pointer('cell', null);
    yield* show(ctx, 18, `${where}: that is outside the board. Return false.`);
    calls.pop();
    return false;
  }
  grid.pointer('cell', r, c);
  if (board[r][c] !== word[index]) {
    grid.mark(r, c, 'bad');
    letters.mark(index, 'compare');
    const why = board[r][c] !== '#'
      ? `it holds '${board[r][c]}' but word[${index}] is '${word[index]}'`
      : ctx.original[r][c] === word[index]
        ? `its '${word[index]}' is exactly what word[${index}] needs, but the cell is already on the current path (#), and a cell may be used only once`
        : `it is already on the current path (shown as #), and a cell may be used only once`;
    yield* show(ctx, 21, `${where}: ${why}. Return false.`);
    calls.pop();
    return false;
  }

  const saved = board[r][c];
  board[r][c] = '#';
  grid.set(r, c, '#').keep(r, c, 'found');
  letters.keep(index, 'found');
  path.push(`${saved}${at(r, c)}`);
  yield* show(
    ctx,
    24,
    `${where}: '${saved}' matches word[${index}]. Mark it # so this path cannot reuse it, then try its neighbours: down, up, right, left.`,
  );

  const found =
    (yield* search(ctx, r + 1, c, index + 1, 'down')) ||
    (yield* search(ctx, r - 1, c, index + 1, 'up')) ||
    (yield* search(ctx, r, c + 1, index + 1, 'right')) ||
    (yield* search(ctx, r, c - 1, index + 1, 'left'));

  board[r][c] = saved;
  grid.set(r, c, saved).keep(r, c, null).pointer('cell', r, c);
  letters.keep(index, null).pointer('index', index);
  path.pop();
  if (found) {
    grid.mark(r, c, 'found');
    yield* show(ctx, 29, `A neighbour finished the word. Put '${saved}' back on the board and pass true up to the caller.`);
  } else {
    grid.mark(r, c, 'bad');
    const label = ctx.labelled ? undefined : 'insight';
    ctx.labelled = true;
    yield* show(
      ctx,
      29,
      `Dead end: none of the four neighbours of ${at(r, c)} continues the word. Restore '${saved}' so other paths may use this cell, and return false.`,
      label,
    );
  }
  calls.pop();
  return found;
}

export default trace;
