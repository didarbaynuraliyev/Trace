import type { ArrayHandle, Frame, GridHandle, SeqHandle, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  board: string[][];
  visited: boolean[][];
  word: string;
  grid: GridHandle;
  seen: GridHandle;
  letters: ArrayHandle;
  path: ArrayHandle;
  calls: SeqHandle;
  frames: number;
}

type Dir = 'start' | 'down' | 'up' | 'right' | 'left';

const at = (r: number, c: number) => `(${r}, ${c})`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function plain(board: string[][], word: string, visited: boolean[][], r: number, c: number, index: number): boolean {
  if (index === word.length) return true;
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) return false;
  if (visited[r][c] || board[r][c] !== word[index]) return false;
  visited[r][c] = true;
  const found =
    plain(board, word, visited, r + 1, c, index + 1) ||
    plain(board, word, visited, r - 1, c, index + 1) ||
    plain(board, word, visited, r, c + 1, index + 1) ||
    plain(board, word, visited, r, c - 1, index + 1);
  visited[r][c] = false;
  return found;
}

const trace: TraceFn<{ board: string[][]; word: string }> = function* ({ board, word }, v) {
  const labels = (k: number) => Array.from({ length: k }, (_, i) => String(i));
  const rows = board.length;
  const cols = board[0].length;
  const ctx: Ctx = {
    v,
    board,
    visited: board.map((row) => row.map(() => false)),
    word,
    grid: v.grid('board  (never modified)', board, { rowLabels: labels(rows), colLabels: labels(cols) }),
    seen: v.grid(
      'visited  (✓ = true: the cell is on the current path)',
      board.map((row) => row.map(() => null)),
      { rowLabels: labels(rows), colLabels: labels(cols) },
    ),
    letters: v.array('word', word.split(''), { style: 'chars' }),
    path: v.array('path', []),
    calls: v.stack('call stack'),
    frames: 0,
  };
  yield* show(
    ctx,
    3,
    `Allocate a separate ${rows} × ${cols} visited matrix, all false. It remembers which cells the current path uses, so the board itself never has to change. That is ${rows * cols} extra booleans.`,
  );
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (yield* search(ctx, r, c, 0, 'start')) {
        ctx.grid.pointer('cell', null);
        ctx.letters.pointer('index', null);
        const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
        yield v.frame(7, `${skipped}A path starting at ${at(r, c)} spells "${word}", so return true.`);
        return true;
      }
    }
  }
  ctx.grid.pointer('cell', null);
  ctx.letters.pointer('index', null);
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
  yield v.frame(
    11,
    `${skipped}No starting cell leads to a full path, so return false. The search was the same as marking the board in place, but it needed ${rows * cols} extra booleans to do it.`,
  );
  return false;
};

function* search(ctx: Ctx, r: number, c: number, index: number, dir: Dir): Generator<Frame, boolean, void> {
  if (ctx.frames >= LIMIT) return plain(ctx.board, ctx.word, ctx.visited, r, c, index);
  const { board, visited, word, grid, seen, letters, path, calls } = ctx;
  const where = dir === 'start' ? `Start at ${at(r, c)}` : `Step ${dir} to ${at(r, c)}`;
  calls.push(`search(${r}, ${c}, ${index})`);

  if (index === word.length) {
    grid.pointer('cell', null);
    seen.pointer('cell', null);
    letters.pointer('index', null);
    yield* show(ctx, 16, `index = ${index} equals the word length: all ${word.length} letters are matched along the path. Return true.`);
    calls.pop();
    return true;
  }
  letters.pointer('index', index);
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) {
    grid.pointer('cell', null);
    seen.pointer('cell', null);
    yield* show(ctx, 19, `${where}: that is outside the board. Return false.`);
    calls.pop();
    return false;
  }
  grid.pointer('cell', r, c);
  seen.pointer('cell', r, c);
  if (visited[r][c] || board[r][c] !== word[index]) {
    grid.mark(r, c, 'bad');
    letters.mark(index, 'compare');
    let why: string;
    if (visited[r][c]) {
      seen.mark(r, c, 'bad');
      why = board[r][c] === word[index]
        ? `its '${board[r][c]}' is exactly what word[${index}] needs, but visited[${r}][${c}] is true: the cell is already on the current path`
        : `visited[${r}][${c}] is true: the cell is already on the current path`;
    } else {
      why = `it holds '${board[r][c]}' but word[${index}] is '${word[index]}'`;
    }
    yield* show(ctx, 22, `${where}: ${why}. Return false.`);
    calls.pop();
    return false;
  }

  visited[r][c] = true;
  seen.set(r, c, '✓').keep(r, c, 'found');
  grid.keep(r, c, 'found');
  letters.keep(index, 'found');
  path.push(`${board[r][c]}${at(r, c)}`);
  yield* show(
    ctx,
    24,
    `${where}: '${board[r][c]}' matches word[${index}]. Set visited[${r}][${c}] = true so this path cannot reuse it, then try its neighbours: down, up, right, left.`,
  );

  const found =
    (yield* search(ctx, r + 1, c, index + 1, 'down')) ||
    (yield* search(ctx, r - 1, c, index + 1, 'up')) ||
    (yield* search(ctx, r, c + 1, index + 1, 'right')) ||
    (yield* search(ctx, r, c - 1, index + 1, 'left'));

  visited[r][c] = false;
  seen.set(r, c, null).keep(r, c, null).pointer('cell', r, c);
  grid.keep(r, c, null).pointer('cell', r, c);
  letters.keep(index, null).pointer('index', index);
  path.pop();
  if (found) {
    grid.mark(r, c, 'found');
    yield* show(ctx, 29, `A neighbour finished the word. Clear visited[${r}][${c}] and pass true up to the caller.`);
  } else {
    grid.mark(r, c, 'bad');
    yield* show(
      ctx,
      29,
      `Dead end: none of the four neighbours of ${at(r, c)} continues the word. Set visited[${r}][${c}] back to false so other paths may use this cell, and return false.`,
    );
  }
  calls.pop();
  return found;
}

export default trace;
