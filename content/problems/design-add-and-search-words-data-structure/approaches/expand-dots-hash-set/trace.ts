import type { ArrayHandle, Frame, SeqHandle, SetHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;
const DETAIL = 3;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const quoted = (text: string) => (text.length <= 12 ? `"${text}"` : `"${text.slice(0, 10)}…"`);
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

interface TrieNode {
  next: Map<string, TrieNode>;
  end: boolean;
}

interface Scene {
  v: Viz;
  calls: SeqHandle;
  vars: VarsHandle;
  candidate: ArrayHandle;
  set: SetHandle;
  words: Set<string>;
  lookups: number;
  total: number;
  hashed: number;
  frames: number;
  quiet: boolean;
  dots: number[];
}

function trieVisits(node: TrieNode, word: string, i: number, counter: { visits: number }): boolean {
  counter.visits++;
  if (i === word.length) return node.end;
  if (word[i] !== '.') {
    const next = node.next.get(word[i]);
    return next !== undefined && trieVisits(next, word, i + 1, counter);
  }
  for (const letter of [...node.next.keys()].sort()) {
    if (trieVisits(node.next.get(letter)!, word, i + 1, counter)) return true;
  }
  return false;
}

function* show(s: Scene, line: number, note: string): Generator<Frame, void, void> {
  if (s.quiet || s.frames >= LIMIT) return;
  s.frames++;
  s.calls.mark(0, 'active');
  s.vars.set('lookups (this search)', s.lookups).set('lookups (all searches)', s.total).set('letters hashed', s.hashed);
  yield s.v.frame(line, note);
}

function* expand(s: Scene, pattern: string[], i: number): Generator<Frame, boolean, void> {
  if (i === pattern.length) {
    const text = pattern.join('');
    s.lookups++;
    s.total++;
    s.hashed += text.length;
    const hit = s.words.has(text);
    if (hit) {
      s.set.mark(text, 'found');
      s.candidate.keep([...s.candidate.values.keys()], 'found');
    }
    if (hit || s.lookups <= DETAIL) {
      s.vars.mark('lookups (this search)', 'active');
      yield* show(
        s,
        17,
        hit
          ? `new String(pattern) builds ${quoted(text)}, and the set contains it: true`
          : s.dots.length === 0
            ? `Build ${quoted(text)} and hash it: not in the set`
            : s.lookups === 1
              ? `Every dot now holds a letter, so build ${quoted(text)} and hash it: not in the set`
              : `Look up ${quoted(text)}: not in the set`,
      );
    }
    if (hit) s.candidate.keep([...s.candidate.values.keys()], null);
    return hit;
  }
  if (pattern[i] !== '.') return yield* expand(s, pattern, i + 1);

  const outer = i === s.dots[0];
  for (const letter of LETTERS) {
    pattern[i] = letter;
    s.candidate.set(i, letter).keep(i, 'active');
    if (yield* expand(s, pattern, i + 1)) return true;
  }
  pattern[i] = '.';
  s.candidate.set(i, '.').keep(i, null);
  if (outer || s.lookups <= DETAIL) {
    s.candidate.mark(i, 'bad');
    const several = s.dots.length > 1 && outer;
    yield* show(
      s,
      28,
      several
        ? s.dots.length === 2
          ? `The first dot tried all 26 letters, and for each of them the second dot tried all 26: ${plural(s.lookups, 'lookup')}, none of them stored. Put the dot back and return false.`
          : `Every combination of letters for the ${s.dots.length} dots was tried: ${plural(s.lookups, 'lookup')}, none of them stored. Put the dot back and return false.`
        : `The dot at position ${i} tried a to z: ${plural(s.lookups, 'lookup')} in this search, none of them stored. Put the dot back and return false.`,
    );
  }
  return false;
}

const trace: TraceFn<{ ops: string[]; args: string[][] }> = function* ({ ops, args }, v) {
  const calls = v.queue('calls  (front = running now)');
  const vars = v.vars();
  const candidate = v.array('pattern  (the char[] being filled in)', [], { style: 'chars' });
  const set = v.set('words  (the HashSet)');
  const s: Scene = {
    v, calls, vars, candidate, set,
    words: new Set(),
    lookups: 0,
    total: 0,
    hashed: 0,
    frames: 0,
    quiet: false,
    dots: [],
  };
  const root: TrieNode = { next: new Map(), end: false };
  const trie = { visits: 0 };
  const out: (boolean | null)[] = [null];

  ops.forEach((op, k) => calls.push(k === 0 ? 'new WordDictionary()' : `${op}(${quoted(args[k][0])})`));
  vars.set('words stored', 0);
  yield* show(s, 2, 'The words go into a HashSet. It answers "is this exact word stored?" in one lookup, but it can\'t look up a pattern with dots in it.');
  calls.shift();

  for (let k = 1; k < ops.length; k++) {
    const text = args[k][0];
    s.quiet = s.frames >= LIMIT;
    candidate.keep([...candidate.values.keys()], null).setAll(text.split(''));

    if (ops[k] === 'addWord') {
      const again = s.words.has(text);
      s.words.add(text);
      set.add(text).mark(text, again ? 'compare' : 'active');
      let node = root;
      for (const letter of text) {
        if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), end: false });
        node = node.next.get(letter)!;
      }
      node.end = true;
      vars.set('words stored', s.words.size).mark('words stored', again ? 'compare' : 'active');
      yield* show(s, 8, again ? `${quoted(text)} is already in the set, so add() changes nothing` : `addWord(${quoted(text)}): add the whole word to the set`);
      out.push(null);
      calls.shift();
      continue;
    }

    s.dots = text.split('').flatMap((c, i) => (c === '.' ? [i] : []));
    s.lookups = 0;
    trieVisits(root, text, 0, trie);
    s.dots.forEach((i) => candidate.mark(i, 'compare'));
    const tries = 26 ** s.dots.length;
    yield* show(
      s,
      12,
      s.dots.length === 0
        ? `search(${quoted(text)}): no dots, so this is a single lookup`
        : `search(${quoted(text)}): the set can't match a dot, so replace ${s.dots.length === 1 ? 'the dot' : 'each dot'} with a to z and look up every resulting word: up to ${plural(tries, 'lookup')}, even if no stored word comes close`,
    );
    const answer: boolean = yield* expand(s, text.split(''), 0);
    vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
    if (!answer && s.dots.length === 0) candidate.mark([...candidate.values.keys()], 'bad');
    yield* show(
      s,
      12,
      answer
        ? `search returns true after ${plural(s.lookups, 'lookup')}`
        : `search returns false after ${plural(s.lookups, 'lookup')}${s.dots.length ? `: every way to fill the ${s.dots.length === 1 ? 'dot' : 'dots'} was hashed and checked` : ''}`,
    );
    out.push(answer);
    calls.shift();
  }

  const skipped = s.frames >= LIMIT ? 'The animation skipped the later calls. ' : '';
  vars.set('lookups (all searches)', s.total).set('letters hashed', s.hashed).mark('lookups (all searches)', 'active');
  yield v.frame(
    null,
    `${skipped}All calls answered with ${plural(s.total, 'lookup')}, each building and hashing a whole word; the trie answers the same searches by visiting ${plural(trie.visits, 'node')}, because a dot only branches into letters that stored words actually have there.`,
  );
  return out;
};

export default trace;
