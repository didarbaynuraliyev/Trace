import type { ArrayHandle, Frame, GridHandle, SeqHandle, SetHandle, TraceFn, TreeHandle, Viz } from '@viz';

interface TrieNode {
  id: string;
  prefix: string;
  next: Map<string, TrieNode>;
  word: string | null;
  reported: boolean;
}

interface Scene {
  v: Viz;
  board: string[][];
  grid: GridHandle;
  words: ArrayHandle;
  wordList: string[];
  trie: TreeHandle;
  found: SetHandle;
  stack: SeqHandle;
  out: string[];
  state: { blanked: boolean; rejected: boolean; pruned: boolean; shared: boolean; lastFound: string | null };
}

const MOVES: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const shown = (prefix: string) => (prefix.length <= 5 ? prefix : `…${prefix.slice(-4)}`);
const at = (r: number, c: number) => `(${r}, ${c})`;

function* dfs(s: Scene, r: number, c: number, parent: TrieNode, from: [number, number] | null): Generator<Frame, void, void> {
  if (r < 0 || c < 0 || r === s.board.length || c === s.board[0].length) return;
  const letter = s.board[r][c];
  const onPath = letter === '#';
  const original = onPath ? (s.grid.get(r, c) as string) : letter;
  const node = parent.next.get(original);

  if (onPath) {
    if (node) {
      s.grid.mark(r, c, 'bad');
      yield s.v.frame(35, `${original} at ${at(r, c)} would spell "${shown(node.prefix)}", but that cell is already on this path ('#'), and a cell may be used only once per word`);
    }
    return;
  }
  if (!node) {
    s.grid.mark(r, c, 'bad');
    if (parent.prefix !== '') s.trie.mark(parent.id, 'compare');
    const first = !s.state.rejected && from !== null;
    if (from !== null) s.state.rejected = true;
    yield s.v.frame(
      35,
      from === null
        ? `No remaining word starts with "${letter}", so a path can't begin at ${at(r, c)}`
        : first
          ? `The neighbour ${at(r, c)} holds "${letter}", but "${shown(parent.prefix)}" has no "${letter}" child in the trie: no word begins "${shown(parent.prefix + letter)}", so don't step there`
          : `No remaining word continues "${shown(parent.prefix)}" with "${letter}": skip ${at(r, c)}`,
    );
    return;
  }

  s.stack.push(`dfs${at(r, c)} "${shown(node.prefix)}"`);
  s.grid.pointer('cell', r, c).keep(r, c, 'active');
  s.trie.pointer('node', node.id).mark(node.id, 'active');
  const blankNote = s.state.blanked ? '' : ` While a cell is on the path, the code overwrites it with '#' (highlighted here), so the walk can't loop back onto it.`;
  s.state.blanked = true;
  yield s.v.frame(
    38,
    from === null
      ? `"${letter}" at ${at(r, c)} is the first letter of some word, so start a walk here.${blankNote}`
      : `"${shown(node.prefix)}" is still a prefix in the trie, so step onto ${letter} at ${at(r, c)}.${blankNote}${
          node.reported ? ` "${shown(node.prefix)}" itself was already reported, and its word was cleared, so it won't be added again.` : ''
        }`,
  );

  if (node.word !== null) {
    const word = node.word;
    s.out.push(word);
    s.found.add(word).mark(word, 'found');
    s.words.keep(s.wordList.indexOf(word), 'found');
    node.word = null;
    node.reported = true;
    s.trie.keep(node.id, 'done').mark(node.id, 'found');
    s.grid.mark(r, c, 'found');
    const previous = s.state.lastFound;
    let common = 0;
    while (previous !== null && common < Math.min(previous.length, word.length) && previous[common] === word[common]) common++;
    const insight = !s.state.shared && common > 0;
    s.state.shared ||= insight;
    s.state.lastFound = word;
    yield s.v.frame(
      40,
      insight
        ? `Found "${word}" on the same walk that found "${previous}": the steps over "${word.slice(0, common)}" were taken once and served both words. Clear the word from its node so it is reported only once.`
        : `"${word}" ends here: add it to the answer and clear it from its node so it is reported only once`,
      insight ? 'insight' : undefined,
    );
  }

  s.board[r][c] = '#';
  for (const [dr, dc] of MOVES) {
    yield* dfs(s, r + dr, c + dc, node, [r, c]);
    s.grid.pointer('cell', r, c);
    s.trie.pointer('node', node.id);
  }

  s.board[r][c] = original;
  s.grid.keep(r, c, null).mark(r, c, 'muted');
  if (node.next.size === 0 && node.word === null) {
    s.trie.mark(node.id, 'bad');
    const first = !s.state.pruned;
    s.state.pruned = true;
    yield s.v.frame(
      50,
      first
        ? `All four neighbours of ${at(r, c)} are done, so restore "${original}". Every word through "${shown(node.prefix)}" has been found, so cut that node off the trie: no later walk will waste time on it.`
        : `Restore "${original}" at ${at(r, c)}. Nothing is left to find below "${shown(node.prefix)}", so cut it off the trie as well.`,
    );
    parent.next.delete(original);
    s.trie.remove(node.id);
  } else {
    yield s.v.frame(
      48,
      from
        ? `All four neighbours of ${at(r, c)} are done: restore "${original}" and back up to ${at(from[0], from[1])}`
        : `All four neighbours of ${at(r, c)} are done: restore "${original}". The walk that started here is over.`,
    );
  }
  s.stack.pop();
  if (from) s.grid.pointer('cell', from[0], from[1]);
  else s.grid.pointer('cell', null);
  s.trie.pointer('node', from ? parent.id : null);
}

const trace: TraceFn<{ board: string[][]; words: string[] }> = function* ({ board, words }, v) {
  const labels = (n: number) => Array.from({ length: n }, (_, i) => String(i));
  const wordsView = v.array('words', words);
  const grid = v.grid('board', board, { rowLabels: labels(board.length), colLabels: labels(board[0].length) });
  const trie = v.tree('trie of the words  (edge = letter, node = prefix)', [], { mode: 'nary' });
  const found = v.set('found');
  const stack = v.stack('call stack');
  const rootId = trie.add('');
  trie.setRoot(rootId);
  const root: TrieNode = { id: rootId, prefix: '', next: new Map(), word: null, reported: false };

  yield v.frame(3, 'Searching the board once per word would repeat the same walks over and over. Put all the words into one trie first.');

  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    let node = root;
    const created: string[] = [];
    for (const letter of word) {
      let child = node.next.get(letter);
      if (!child) {
        const prefix = node.prefix + letter;
        child = { id: trie.addChild(node.id, shown(prefix), letter), prefix, next: new Map(), word: null, reported: false };
        node.next.set(letter, child);
        created.push(prefix);
      }
      node = child;
    }
    node.word = word;
    trie.keep(node.id, 'found').mark(node.id, 'active');
    wordsView.pointer('w', w).mark(w, 'active');
    const reused = word.length - created.length;
    yield v.frame(
      25,
      created.length === 0
        ? `"${word}" is already a path in the trie, left by a longer word, so only its last node needs to remember the word`
        : reused > 0
          ? `Insert "${word}": its first ${reused === 1 ? 'letter is' : `${reused} letters are`} already in the trie, so only ${created.map((p) => `"${shown(p)}"`).join(', ')} ${created.length === 1 ? 'is' : 'are'} new`
          : `Insert "${word}" as a new branch from the root. Its last node remembers the whole word.`,
    );
  }
  wordsView.pointer('w', null);

  const s: Scene = {
    v, board, grid, words: wordsView, wordList: words, trie, found, stack, out: [],
    state: { blanked: false, rejected: false, pruned: false, shared: false, lastFound: null },
  };
  yield v.frame(5, 'Now try every cell as a starting point and walk the board and the trie together: a step is taken only if the trie has a child for that letter.');

  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      grid.pointer('start', r, c);
      s.state.lastFound = null;
      yield* dfs(s, r, c, root, null);
    }
  }

  grid.pointer('start', null).pointer('cell', null);
  trie.pointer('node', null);
  yield v.frame(
    10,
    s.out.length
      ? `Every cell has been tried. Found ${s.out.length} word${s.out.length === 1 ? '' : 's'}: ${s.out.join(', ')}.`
      : 'Every cell has been tried, and no word can be traced on the board',
  );
  return s.out;
};

export default trace;
