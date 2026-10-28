import type { ArrayHandle, Frame, SeqHandle, TraceFn, TreeHandle, Viz } from '@viz';

const shown = (prefix: string) => (prefix.length <= 5 ? prefix : `…${prefix.slice(-4)}`);
const quoted = (text: string) => (text.length <= 12 ? `"${text}"` : `"${text.slice(0, 10)}…"`);

interface Scene {
  v: Viz;
  calls: SeqHandle;
  stack: SeqHandle;
  pattern: ArrayHandle;
  trie: TreeHandle;
  root: string;
  ends: Set<string>;
  prefixOf: Map<string, string>;
  state: { backtracked: boolean };
}

const frame = (s: Scene, line: number, note: string, label?: string): Frame => {
  s.calls.mark(0, 'active');
  return s.v.frame(line, note, label);
};

const nameOf = (s: Scene, id: string) => (id === s.root ? 'the root' : `"${shown(s.prefixOf.get(id)!)}"`);
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const childrenOf = (s: Scene, id: string): [string, string][] =>
  s.trie
    .children(id)
    .filter((c): c is string => c !== null)
    .map((c) => [s.prefixOf.get(c)!.slice(-1), c] as [string, string])
    .sort((a, b) => a[0].localeCompare(b[0]));

function* matches(s: Scene, word: string, i: number, node: string): Generator<Frame, boolean, void> {
  const here = s.prefixOf.get(node)!;
  s.stack.push(`matches(i=${i}, ${node === s.root ? 'root' : `"${shown(here)}"`})`);
  s.trie.pointer('node', node).mark(node, 'active');
  s.pattern.pointer('i', i < word.length ? i : null);

  if (i === word.length) {
    const ok = s.ends.has(node);
    s.trie.mark(node, ok ? 'found' : 'bad');
    yield frame(
      s,
      25,
      ok
        ? `Every position of the pattern is used up and "${shown(here)}" is a stored word: true`
        : `Every position is used up, but "${shown(here)}" is only the start of a longer word, not a stored word: false`,
    );
    s.stack.pop();
    return ok;
  }

  const letter = word[i];
  if (letter !== '.') {
    const next = childrenOf(s, node).find(([l]) => l === letter)?.[1] ?? null;
    if (next === null) {
      s.pattern.mark(i, 'bad');
      s.trie.mark(node, 'bad');
      yield frame(s, 30, `Position ${i} must be "${letter}", but ${nameOf(s, node)} has no edge for "${letter}": this branch fails`);
      s.stack.pop();
      return false;
    }
    s.pattern.mark(i, 'active');
    s.trie.mark(next, 'compare');
    yield frame(s, 30, `Position ${i} must be "${letter}": only one edge can match, so follow it to "${shown(here + letter)}"`);
    const ok: boolean = yield* matches(s, word, i + 1, next);
    s.stack.pop();
    return ok;
  }

  const kids = childrenOf(s, node);
  s.pattern.mark(i, 'active');
  kids.forEach(([, c]) => s.trie.mark(c, 'compare'));
  yield frame(
    s,
    32,
    kids.length
      ? kids.length === 1
        ? `Position ${i} is a dot, so any letter fits. ${upper(nameOf(s, node))} has a single child, "${kids[0][0]}", so that is the only letter worth trying.`
        : `Position ${i} is a dot, so any letter fits. ${upper(nameOf(s, node))} has ${kids.length} children (${kids.map(([l]) => l).join(', ')}); try them one by one.`
      : `Position ${i} is a dot, but ${nameOf(s, node)} has no children at all, so nothing can fill it`,
  );
  for (let k = 0; k < kids.length; k++) {
    const [l, child] = kids[k];
    s.trie.pointer('node', node).mark(child, 'active');
    s.pattern.pointer('i', i).mark(i, 'active');
    yield frame(s, 33, `Let the dot be "${l}": can the rest of the pattern be matched below "${shown(here + l)}"?`);
    const ok: boolean = yield* matches(s, word, i + 1, child);
    s.trie.pointer('node', node);
    s.pattern.pointer('i', i);
    if (ok) {
      s.trie.mark(child, 'found');
      const rest = kids.slice(k + 1).map(([x]) => x);
      yield frame(
        s,
        34,
        rest.length
          ? `The "${l}" branch matched, so ${rest.join(', ')} never need to be tried: return true`
          : `The "${l}" branch matched: return true`,
      );
      s.stack.pop();
      return true;
    }
    if (k + 1 < kids.length) {
      const insight = !s.state.backtracked;
      s.state.backtracked = true;
      s.trie.mark(child, 'bad').mark(kids[k + 1][1], 'compare');
      yield frame(
        s,
        33,
        `The "${l}" branch is a dead end. Back up to ${nameOf(s, node)} and let the dot be the next letter, "${kids[k + 1][0]}"`,
        insight ? 'insight' : undefined,
      );
    }
  }
  s.trie.mark(node, 'bad');
  yield frame(s, 37, `No letter at position ${i} leads to a match below ${nameOf(s, node)}: return false`);
  s.stack.pop();
  return false;
}

const trace: TraceFn<{ ops: string[]; args: string[][] }> = function* ({ ops, args }, v) {
  const calls = v.queue('calls  (front = running now)');
  const vars = v.vars();
  const pattern = v.array('argument', [], { style: 'chars' });
  const trie = v.tree('trie  (edge = letter, node = prefix spelled from the root)', [], { mode: 'nary' });
  const stack = v.stack('call stack');
  const root = trie.add('');
  trie.setRoot(root);
  const s: Scene = {
    v, calls, stack, pattern, trie, root,
    ends: new Set<string>(),
    prefixOf: new Map([[root, '']]),
    state: { backtracked: false },
  };
  const out: (boolean | null)[] = [null];

  ops.forEach((op, k) => calls.push(k === 0 ? 'new WordDictionary()' : `${op}(${quoted(args[k][0])})`));
  trie.pointer('node', root);
  vars.set('words stored', 0);
  yield frame(s, 2, 'The dictionary is a trie that starts as a lone root node: the empty prefix.');
  calls.shift();

  for (let k = 1; k < ops.length; k++) {
    const text = args[k][0];
    pattern.keep([...pattern.values.keys()], null).setAll(text.split('')).pointer('i', null);
    trie.pointer('node', root).mark(root, 'active');

    if (ops[k] === 'addWord') {
      yield frame(s, 8, `addWord(${quoted(text)}): walk down from the root, adding the letter edges that are missing`);
      let node = root;
      for (let i = 0; i < text.length; i++) {
        const letter = text[i];
        const prefix = text.slice(0, i + 1);
        const existing = childrenOf(s, node).find(([l]) => l === letter)?.[1] ?? null;
        const child = existing ?? trie.addChild(node, shown(prefix), letter);
        s.prefixOf.set(child, prefix);
        pattern.pointer('i', i).mark(i, 'active');
        trie.pointer('node', child).mark(child, 'active');
        if (i < 12 || i === text.length - 1) {
          yield frame(
            s,
            existing ? 14 : 12,
            existing
              ? `"${shown(prefix)}" already exists from an earlier word, so reuse it`
              : `No edge for "${letter}" below ${nameOf(s, node)} yet, so create "${shown(prefix)}"`,
          );
        }
        pattern.keep(i, 'done');
        node = child;
      }
      const again = s.ends.has(node);
      s.ends.add(node);
      trie.keep(node, 'found').mark(node, 'found');
      vars.set('words stored', s.ends.size).mark('words stored', again ? 'compare' : 'active');
      yield frame(
        s,
        16,
        again ? `${quoted(text)} was already stored, so nothing changes` : `Flag "${shown(text)}" as the end of a stored word`,
      );
      out.push(null);
    } else {
      const dots = text.split('').filter((c) => c === '.').length;
      yield frame(
        s,
        20,
        dots
          ? `search(${quoted(text)}): fixed letters leave only one edge to follow, but each dot may need every child of the node it reaches`
          : `search(${quoted(text)}): no dots, so this is a plain walk down one path`,
      );
      const answer: boolean = yield* matches(s, text, 0, root);
      pattern.pointer('i', null);
      trie.pointer('node', null);
      vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
      yield frame(s, 20, answer ? `search returns true` : `search returns false: no stored word fits ${quoted(text)}`);
      out.push(answer);
    }
    calls.shift();
  }

  yield v.frame(null, 'All calls answered.');
  return out;
};

export default trace;
