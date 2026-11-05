import type { ArrayHandle, Frame, GridHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  board: string[][];
  grid: GridHandle;
  words: ArrayHandle;
  letters: ArrayHandle;
  vars: VarsHandle;
  found: ArrayHandle;
  walked: Map<string, string>;
  calls: number;
  repeated: number;
  frames: number;
  explainedRepeat: boolean;
  explainedMiss: boolean;
}

type Dir = 'start' | 'down' | 'up' | 'right' | 'left';

const at = (r: number, c: number) => `(${r}, ${c})`;
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

function count(ctx: Ctx) {
  ctx.vars.set('search calls', ctx.calls).set('repeated steps', ctx.repeated);
}

function remember(ctx: Ctx, key: string, word: string): string | null {
  const first = ctx.walked.get(key);
  if (first === undefined) {
    ctx.walked.set(key, word);
    return null;
  }
  if (first === word) return null;
  ctx.repeated++;
  return first;
}

function plain(ctx: Ctx, word: string, r: number, c: number, index: number, key: string): boolean {
  const { board } = ctx;
  ctx.calls++;
  if (index === word.length) return true;
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) return false;
  if (board[r][c] !== word[index]) return false;
  const here = `${key}>${r},${c}`;
  remember(ctx, here, word);
  const saved = board[r][c];
  board[r][c] = '#';
  const found =
    plain(ctx, word, r + 1, c, index + 1, here) ||
    plain(ctx, word, r - 1, c, index + 1, here) ||
    plain(ctx, word, r, c + 1, index + 1, here) ||
    plain(ctx, word, r, c - 1, index + 1, here);
  board[r][c] = saved;
  return found;
}

const trace: TraceFn<{ board: string[][]; words: string[] }> = function* ({ board, words }, v) {
  const labels = (n: number) => Array.from({ length: n }, (_, i) => String(i));
  const ctx: Ctx = {
    v,
    board,
    words: v.array('words', words),
    grid: v.grid('board', board, { rowLabels: labels(board.length), colLabels: labels(board[0].length) }),
    letters: v.array('word being searched', [], { style: 'chars' }),
    vars: v.vars(),
    found: v.array('found', []),
    walked: new Map(),
    calls: 0,
    repeated: 0,
    frames: 0,
    explainedRepeat: false,
    explainedMiss: false,
  };
  const out: string[] = [];
  count(ctx);
  yield* show(ctx, 4, 'Treat every word as its own Word Search: for each word, try every cell as a start and backtrack, with nothing shared between words.');

  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    ctx.words.pointer('w', w).mark(w, 'active');
    ctx.letters.keep([...ctx.letters.values.keys()], null).setAll(word.split('')).pointer('index', null);
    ctx.grid.pointer('cell', null);
    const starts = board.flat().filter((letter) => letter === word[0]).length;
    count(ctx);
    yield* show(
      ctx,
      5,
      `exist(board, "${word}"): a brand-new search. ${
        starts === 0 ? `No cell holds '${word[0]}', but the loop still tries all ${board.length * board[0].length} cells.` : `Every cell is tried as a start; ${plural(starts, 'cell')} hold${starts === 1 ? 's' : ''} '${word[0]}'.`
      }`,
    );
    let hit = false;
    for (let r = 0; r < board.length && !hit; r++) {
      for (let c = 0; c < board[0].length && !hit; c++) {
        hit = yield* search(ctx, word, r, c, 0, 'start', '');
      }
    }
    count(ctx);
    ctx.grid.pointer('cell', null);
    ctx.letters.pointer('index', null);
    ctx.words.pointer('w', w);
    if (hit) {
      out.push(word);
      ctx.found.push(word);
      ctx.words.keep(w, 'found');
      yield* show(ctx, 6, `"${word}" can be traced: add it to the answer and move on to the next word, starting over from scratch.`);
    } else {
      ctx.words.keep(w, 'muted');
      ctx.words.mark(w, 'bad');
      yield* show(ctx, 20, `No start spells "${word}": exist returns false, and the next word starts over from scratch.`);
    }
  }

  ctx.words.pointer('w', null);
  ctx.vars.mark('repeated steps', 'active');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
  yield v.frame(
    9,
    `${skipped}Found ${out.length ? out.join(', ') : 'nothing'} with ${plural(ctx.calls, 'search call')}. ${plural(ctx.repeated, 'step')} re-walked a path an earlier word had already walked. With 3·10⁴ words that share beginnings, that repetition is what times out.`,
  );
  return out;
};

function* search(ctx: Ctx, word: string, r: number, c: number, index: number, dir: Dir, key: string): Generator<Frame, boolean, void> {
  if (ctx.frames >= LIMIT) return plain(ctx, word, r, c, index, key);
  const { board, grid, letters } = ctx;
  ctx.calls++;
  const where = dir === 'start' ? `Start at ${at(r, c)}` : `Step ${dir} to ${at(r, c)}`;

  if (index === word.length) {
    count(ctx);
    grid.pointer('cell', null);
    letters.pointer('index', null);
    yield* show(ctx, 25, `index = ${index}: all ${word.length} letters of "${word}" are matched. Return true.`);
    return true;
  }
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) return false;
  if (board[r][c] !== word[index]) {
    if (index === 0) return false;
    count(ctx);
    grid.pointer('cell', r, c).mark(r, c, 'bad');
    letters.pointer('index', index).mark(index, 'compare');
    const why =
      board[r][c] === '#'
        ? 'that cell is already on this path (#)'
        : ctx.explainedMiss
          ? `'${board[r][c]}' ≠ '${word[index]}'`
          : `it holds '${board[r][c]}', but word[${index}] is '${word[index]}'`;
    ctx.explainedMiss = true;
    yield* show(ctx, 31, `${where}: ${why}. Return false.`);
    return false;
  }

  const here = `${key}>${r},${c}`;
  const earlier = remember(ctx, here, word);
  const saved = board[r][c];
  board[r][c] = '#';
  count(ctx);
  grid.set(r, c, '#').keep(r, c, 'found').pointer('cell', r, c);
  letters.pointer('index', index).keep(index, 'found');
  let note: string;
  if (earlier !== null) {
    grid.mark(r, c, 'bad');
    ctx.vars.mark('repeated steps', 'bad');
    const prefix = word.slice(0, index + 1);
    note = ctx.explainedRepeat
      ? `${where}: '${saved}' matches. Repeated: "${earlier}" already walked "${prefix}" along these exact cells.`
      : `${where}: '${saved}' matches word[${index}]. But "${earlier}" already walked "${prefix}" along these exact cells. A separate search per word can't reuse that work, so it walks it again.`;
    ctx.explainedRepeat = true;
  } else {
    note = `${where}: '${saved}' matches word[${index}]. Mark it # and try its neighbours: down, up, right, left.`;
  }
  yield* show(ctx, 34, note);

  const found =
    (yield* search(ctx, word, r + 1, c, index + 1, 'down', here)) ||
    (yield* search(ctx, word, r - 1, c, index + 1, 'up', here)) ||
    (yield* search(ctx, word, r, c + 1, index + 1, 'right', here)) ||
    (yield* search(ctx, word, r, c - 1, index + 1, 'left', here));

  board[r][c] = saved;
  grid.set(r, c, saved).keep(r, c, null);
  letters.keep(index, null);
  if (!found) {
    count(ctx);
    grid.pointer('cell', r, c).mark(r, c, 'muted');
    letters.pointer('index', index);
    yield* show(ctx, 39, `Dead end at ${at(r, c)}: no neighbour continues "${word.slice(0, index + 1)}". Restore '${saved}' and return false.`);
  }
  return found;
}

export default trace;
