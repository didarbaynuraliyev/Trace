import type { ArrayHandle, Frame, GridHandle, SetHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Scene {
  v: Viz;
  board: string[][];
  grid: GridHandle;
  words: ArrayHandle;
  wordList: string[];
  path: ArrayHandle;
  vars: VarsHandle;
  prefixSet: SetHandle;
  remainingSet: SetHandle;
  foundList: ArrayHandle;
  prefixes: Set<string>;
  remaining: Set<string>;
  chars: string[];
  out: string[];
  steps: number;
  hashed: number;
  frames: number;
  state: { blocked: boolean; rejected: boolean; stale: boolean; copied: boolean };
}

const MOVES: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const at = (r: number, c: number) => `(${r}, ${c})`;
const shown = (text: string) => (text.length <= 6 ? text : `…${text.slice(-5)}`);
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

function* show(s: Scene, line: number, note: string): Generator<Frame, void, void> {
  if (s.frames >= LIMIT) return;
  s.frames++;
  s.vars.set('steps', s.steps).set('letters copied + hashed', s.hashed);
  yield s.v.frame(line, note);
}

const alive = (s: Scene, text: string) => [...s.remaining].some((word) => word.startsWith(text));

function plain(s: Scene, r: number, c: number) {
  const { board } = s;
  if (r < 0 || c < 0 || r === board.length || c === board[0].length || board[r][c] === '#') return;
  const letter = board[r][c];
  s.chars.push(letter);
  const text = s.chars.join('');
  s.steps++;
  s.hashed += text.length;
  if (s.prefixes.has(text)) {
    if (s.remaining.delete(text)) s.out.push(text);
    board[r][c] = '#';
    for (const [dr, dc] of MOVES) plain(s, r + dr, c + dc);
    board[r][c] = letter;
  }
  s.chars.pop();
}

function* dfs(s: Scene, r: number, c: number, from: [number, number] | null): Generator<Frame, void, void> {
  if (s.frames >= LIMIT) {
    plain(s, r, c);
    return;
  }
  const { board, grid, path } = s;
  if (r < 0 || c < 0 || r === board.length || c === board[0].length) return;
  if (board[r][c] === '#') {
    const original = grid.get(r, c) as string;
    const would = s.chars.join('') + original;
    if (!s.state.blocked && s.prefixes.has(would)) {
      s.state.blocked = true;
      grid.mark(r, c, 'bad');
      yield* show(s, 24, `'${original}' at ${at(r, c)} would make "${shown(would)}", but that cell is already on this path ('#'), so return before building anything`);
    }
    return;
  }

  const letter = board[r][c];
  s.chars.push(letter);
  path.push(letter);
  const text = s.chars.join('');
  s.steps++;
  s.hashed += text.length;
  grid.pointer('cell', r, c);
  s.vars.mark('letters copied + hashed', 'active');

  if (!s.prefixes.has(text)) {
    grid.mark(r, c, 'bad');
    path.mark(s.chars.length - 1, 'bad');
    const explain = !s.state.copied && text.length > 1;
    const copy = explain ? ` path.toString() copied ${text.length === 2 ? 'both' : `all ${text.length}`} letters into a new String and hashed them just to learn that.` : '';
    s.state.copied ||= explain;
    const first = !s.state.rejected && from !== null;
    if (from !== null) s.state.rejected = true;
    yield* show(
      s,
      29,
      from === null
        ? `No word starts with "${letter}", so nothing can begin at ${at(r, c)}.${copy}`
        : first
          ? `"${shown(text)}" is not in prefixes: no word begins that way, so don't go further.${copy}`
          : `"${shown(text)}" is not a prefix: undo the letter.${copy}`,
    );
  } else {
    grid.keep(r, c, 'active');
    path.mark(s.chars.length - 1, 'active');
    s.prefixSet.mark(text, 'active');
    const stale = !alive(s, text);
    let note: string;
    if (stale && !s.state.stale) {
      s.state.stale = true;
      grid.mark(r, c, 'bad');
      note = `"${shown(text)}" is in prefixes, so keep walking, even though every word that starts with it has already been found. A set of strings can't forget a prefix the way the trie cuts off a finished branch, so this walk is wasted.`;
    } else {
      const explain = !s.state.copied && text.length > 1;
      const copy = explain ? ` Finding that out cost a copy and a hash of ${text.length === 2 ? 'both' : `all ${text.length}`} letters, where a trie would follow one pointer.` : '';
      s.state.copied ||= explain;
      note =
        from === null
          ? `"${letter}" is in prefixes, so start a walk at ${at(r, c)}.${copy}`
          : `"${shown(text)}" is in prefixes, so step onto '${letter}' at ${at(r, c)}.${copy}`;
    }
    yield* show(s, 29, note);

    if (s.remaining.has(text)) {
      s.remaining.delete(text);
      s.remainingSet.delete(text);
      s.out.push(text);
      s.foundList.push(text);
      s.words.keep(s.wordList.indexOf(text), 'found');
      grid.mark(r, c, 'found');
      s.prefixSet.mark(text, 'found');
      yield* show(s, 31, `"${text}" is still in remaining: remove it and add it to the answer. Removing it means a second trace of "${text}" won't be reported again.`);
    } else if (s.wordList.includes(text)) {
      grid.mark(r, c, 'compare');
      yield* show(s, 30, `"${text}" is a word, but it was already removed from remaining, so it is not reported twice`);
    }

    board[r][c] = '#';
    grid.set(r, c, '#');
    for (const [dr, dc] of MOVES) {
      yield* dfs(s, r + dr, c + dc, [r, c]);
      grid.pointer('cell', r, c);
    }
    board[r][c] = letter;
    grid.set(r, c, letter).keep(r, c, null).mark(r, c, 'muted');
    yield* show(
      s,
      38,
      from
        ? `All four neighbours of ${at(r, c)} are done: restore '${letter}', drop it from path and back up to ${at(from[0], from[1])}`
        : `All four neighbours of ${at(r, c)} are done: restore '${letter}'. The walk that started here is over.`,
    );
  }
  s.chars.pop();
  path.pop();
  if (from) grid.pointer('cell', from[0], from[1]);
  else grid.pointer('cell', null);
}

const trace: TraceFn<{ board: string[][]; words: string[] }> = function* ({ board, words }, v) {
  const labels = (n: number) => Array.from({ length: n }, (_, i) => String(i));
  const s: Scene = {
    v,
    board,
    words: v.array('words', words),
    wordList: words,
    grid: v.grid('board', board, { rowLabels: labels(board.length), colLabels: labels(board[0].length) }),
    path: v.array('path  (the StringBuilder)', [], { style: 'chars' }),
    vars: v.vars(),
    prefixSet: v.set('prefixes  (every beginning of every word)'),
    remainingSet: v.set('remaining  (words not found yet)'),
    foundList: v.array('found', []),
    prefixes: new Set(),
    remaining: new Set(),
    chars: [],
    out: [],
    steps: 0,
    hashed: 0,
    frames: 0,
    state: { blocked: false, rejected: false, stale: false, copied: false },
  };
  s.vars.set('letters stored in prefixes', 0);

  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    const added: string[] = [];
    for (let end = 1; end <= word.length; end++) {
      const prefix = word.slice(0, end);
      if (!s.prefixes.has(prefix)) {
        s.prefixes.add(prefix);
        s.prefixSet.add(prefix).mark(prefix, 'active');
        added.push(prefix);
      }
    }
    s.remaining.add(word);
    s.remainingSet.add(word);
    const stored = [...s.prefixes].reduce((sum, prefix) => sum + prefix.length, 0);
    s.vars.set('letters stored in prefixes', stored).mark('letters stored in prefixes', 'active');
    s.words.pointer('w', w).mark(w, 'active');
    const reused = word.length - added.length;
    yield* show(
      s,
      7,
      added.length === 0
        ? `Every prefix of "${word}" is already in the set, left by a longer word. Only remaining gains "${word}".`
        : reused > 0
          ? `Add the prefixes of "${word}": ${reused === 1 ? 'the first is' : `the first ${reused} are`} already there, so only ${added.map((p) => `"${shown(p)}"`).join(', ')} ${added.length === 1 ? 'is' : 'are'} new. Each is a separate String holding all of its letters.`
          : `Add every prefix of "${word}": ${added.map((p) => `"${shown(p)}"`).join(', ')}, each a separate String, and put "${word}" itself into remaining.`,
    );
  }
  s.words.pointer('w', null);

  yield* show(s, 13, 'Now walk the board from every cell. Each step appends a letter to path, turns path into a new String, and looks that String up in prefixes.');
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      s.grid.pointer('start', r, c);
      yield* dfs(s, r, c, null);
    }
  }

  s.grid.pointer('start', null).pointer('cell', null);
  s.vars.set('steps', s.steps).set('letters copied + hashed', s.hashed).mark('letters copied + hashed', 'active');
  const skipped = s.frames >= LIMIT ? 'The animation skipped the later steps. ' : '';
  yield v.frame(
    18,
    `${skipped}Found ${s.out.length ? s.out.join(', ') : 'no word'}. The walk took ${plural(s.steps, 'step')}, and each one copied and hashed the whole path: ${plural(s.hashed, 'letter')} in all, where the trie follows one child pointer per step.`,
  );
  return s.out;
};

export default trace;
