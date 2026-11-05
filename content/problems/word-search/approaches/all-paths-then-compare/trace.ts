import type { ArrayHandle, Frame, GridHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  board: string[][];
  word: string;
  grid: GridHandle;
  letters: ArrayHandle;
  path: ArrayHandle;
  vars: VarsHandle;
  chars: string[];
  cells: [number, number][];
  calls: number;
  paths: number;
  frames: number;
  steps: number;
  explainedUsed: boolean;
  explainedLate: boolean;
}

type Dir = 'start' | 'down' | 'up' | 'right' | 'left';

const at = (r: number, c: number) => `(${r}, ${c})`;
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function plainWalk(ctx: Ctx, r: number, c: number): boolean {
  const { board, word, chars } = ctx;
  ctx.calls++;
  if (r < 0 || c < 0 || r === board.length || c === board[0].length || board[r][c] === '#') return false;
  const saved = board[r][c];
  chars.push(saved);
  let found: boolean;
  if (chars.length === word.length) {
    ctx.paths++;
    found = chars.join('') === word;
  } else {
    board[r][c] = '#';
    found = plainWalk(ctx, r + 1, c) || plainWalk(ctx, r - 1, c) || plainWalk(ctx, r, c + 1) || plainWalk(ctx, r, c - 1);
    board[r][c] = saved;
  }
  chars.pop();
  return found;
}

function letterByLetterCalls(board: string[][], word: string): number {
  let calls = 0;
  const search = (r: number, c: number, index: number): boolean => {
    calls++;
    if (index === word.length) return true;
    if (r < 0 || c < 0 || r === board.length || c === board[0].length) return false;
    if (board[r][c] !== word[index]) return false;
    const saved = board[r][c];
    board[r][c] = '#';
    const found = search(r + 1, c, index + 1) || search(r - 1, c, index + 1) || search(r, c + 1, index + 1) || search(r, c - 1, index + 1);
    board[r][c] = saved;
    return found;
  };
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      if (search(r, c, 0)) return calls;
    }
  }
  return calls;
}

function count(ctx: Ctx) {
  ctx.vars.set('walk calls', ctx.calls).set('full paths compared', ctx.paths);
}

const trace: TraceFn<{ board: string[][]; word: string }> = function* ({ board, word }, v) {
  const labels = (k: number) => Array.from({ length: k }, (_, i) => String(i));
  const pruned = letterByLetterCalls(board.map((row) => [...row]), word);
  const ctx: Ctx = {
    v,
    board,
    word,
    grid: v.grid('board', board, { rowLabels: labels(board.length), colLabels: labels(board[0].length) }),
    letters: v.array('word', word.split(''), { style: 'chars' }),
    path: v.array('path  (the StringBuilder)', [], { style: 'chars' }),
    vars: v.vars(),
    chars: [],
    cells: [],
    calls: 0,
    paths: 0,
    frames: 0,
    steps: 0,
    explainedUsed: false,
    explainedLate: false,
  };
  count(ctx);
  yield* show(
    ctx,
    3,
    `Don't look at the letters while walking: build every path of ${plural(word.length, 'cell')} from every start, and compare a path with "${word}" only once it is complete.`,
  );
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      if (yield* walk(ctx, r, c, 'start')) {
        count(ctx);
        ctx.grid.pointer('cell', null);
        ctx.vars.mark('walk calls', 'active');
        const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
        yield v.frame(
          7,
          `${skipped}A full path from ${at(r, c)} spells "${word}": return true. Building whole paths took ${plural(ctx.calls, 'walk call')} and ${plural(ctx.paths, 'comparison')}; checking each letter as the path grows needs only ${plural(pruned, 'call')} on this board.`,
        );
        return true;
      }
      if (ctx.frames < LIMIT) {
        count(ctx);
        ctx.grid.pointer('cell', r, c).mark(r, c, 'bad');
        yield* show(ctx, 6, `Every path of ${plural(word.length, 'cell')} from ${at(r, c)} has been built, and none spells "${word}". Try the next start.`);
      }
    }
  }
  count(ctx);
  ctx.grid.pointer('cell', null);
  ctx.vars.mark('walk calls', 'active');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
  yield v.frame(
    11,
    `${skipped}No path spells "${word}": return false. That took ${plural(ctx.calls, 'walk call')} and ${plural(ctx.paths, 'full path')} compared, where checking each letter as the path grows needs only ${plural(pruned, 'call')} on this board.`,
  );
  return false;
};

function* walk(ctx: Ctx, r: number, c: number, dir: Dir): Generator<Frame, boolean, void> {
  if (ctx.frames >= LIMIT) return plainWalk(ctx, r, c);
  const { board, word, grid, letters, path, chars, cells } = ctx;
  ctx.calls++;
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) return false;
  if (board[r][c] === '#') {
    if (!ctx.explainedUsed) {
      ctx.explainedUsed = true;
      count(ctx);
      grid.pointer('cell', r, c).mark(r, c, 'bad');
      yield* show(ctx, 16, `Stepping ${dir} reaches ${at(r, c)}, which is already on this path (#). A path may not reuse a cell, so return false. That is the only check made before the path is full.`);
    }
    return false;
  }

  const saved = board[r][c];
  chars.push(saved);
  cells.push([r, c]);
  path.push(saved);
  grid.pointer('cell', r, c).keep(r, c, 'active');
  let found: boolean;

  if (chars.length === word.length) {
    ctx.paths++;
    const text = chars.join('');
    found = text === word;
    count(ctx);
    ctx.vars.mark('full paths compared', 'active');
    let wrong = 0;
    while (wrong < word.length && text[wrong] === word[wrong]) wrong++;
    for (let k = 0; k < chars.length; k++) {
      const mark = found || k < wrong ? 'found' : k === wrong ? 'bad' : 'muted';
      path.mark(k, mark);
      grid.mark(cells[k][0], cells[k][1], mark);
    }
    if (!found) letters.mark(wrong, 'compare');
    let note: string;
    if (found) {
      note = `The path has ${plural(word.length, 'letter')}, so compare it: "${text}" equals "${word}". Return true.`;
    } else if (!ctx.explainedLate && wrong < word.length - 1) {
      ctx.explainedLate = true;
      note = `The path has ${plural(word.length, 'letter')}, so compare it: "${text}" ≠ "${word}". It went wrong at letter ${wrong + 1} ('${text[wrong]}' instead of '${word[wrong]}'), but nothing noticed until the whole path was built.`;
    } else {
      note = `Full path "${text}" ≠ "${word}" (wrong from letter ${wrong + 1}). Return false.`;
    }
    yield* show(ctx, 22, note);
  } else {
    board[r][c] = '#';
    grid.set(r, c, '#');
    ctx.steps++;
    count(ctx);
    const text = chars.join('');
    const note =
      dir === 'start'
        ? `Start a path at ${at(r, c)} with '${saved}'. Its letter is not checked: every path of ${plural(word.length, 'cell')} from here will be built. Mark the cell # so the path can't reuse it.`
        : ctx.steps <= 3
          ? `Step ${dir} onto '${saved}' at ${at(r, c)}: the path is "${text}". It is not full yet, so mark the cell # and keep extending without checking any letter.`
          : `Step ${dir} onto '${saved}': path "${text}", not full yet, so keep extending.`;
    yield* show(ctx, 24, note);
    found =
      (yield* walk(ctx, r + 1, c, 'down')) ||
      (yield* walk(ctx, r - 1, c, 'up')) ||
      (yield* walk(ctx, r, c + 1, 'right')) ||
      (yield* walk(ctx, r, c - 1, 'left'));
    board[r][c] = saved;
    grid.set(r, c, saved);
  }
  chars.pop();
  cells.pop();
  path.pop();
  grid.keep(r, c, null);
  return found;
}

export default trace;
