import type { TraceFn } from '@viz';

const STEPS = 12;
const shown = (prefix: string) => (prefix.length <= 5 ? prefix : `…${prefix.slice(-4)}`);
const quoted = (text: string) => (text.length <= 12 ? `"${text}"` : `"${text.slice(0, 10)}…"`);

const trace: TraceFn<{ ops: string[]; args: string[][] }> = function* ({ ops, args }, v) {
  const calls = v.queue('calls  (front = running now)');
  const vars = v.vars();
  const word = v.array('argument', [], { style: 'chars' });
  const trie = v.tree('trie  (edge = letter, node = prefix spelled from the root)', [], { mode: 'nary' });
  const root = trie.add('');
  trie.setRoot(root);
  const ends = new Set<string>();
  const out: (boolean | null)[] = [null];
  let branched = false;

  ops.forEach((op, k) => calls.push(k === 0 ? 'new Trie()' : `${op}(${quoted(args[k][0])})`));
  const frame = (line: number, note: string, label?: string) => {
    calls.mark(0, 'active');
    return v.frame(line, note, label);
  };
  const name = (id: string) => (id === root ? 'the root' : `"${trie.value(id)}"`);
  const Name = (id: string) => (id === root ? 'The root' : `"${trie.value(id)}"`);

  trie.pointer('node', root);
  vars.set('words stored', 0);
  yield frame(2, 'The trie starts as a lone root node, the empty prefix. Each word will become a path of letter edges below it.');
  calls.shift();

  for (let k = 1; k < ops.length; k++) {
    const op = ops[k];
    const text = args[k][0];
    word.keep([...word.values.keys()], null).setAll(text.split('')).pointer('i', null);
    let node: string | null = root;
    trie.pointer('node', root).mark(root, 'active');

    if (op === 'insert') {
      yield frame(8, `insert(${quoted(text)}): start at the root and follow one edge per letter, creating edges that are missing`);
      let reused = false;
      for (let i = 0; i < text.length; i++) {
        const letter = text[i];
        const prefix = text.slice(0, i + 1);
        const existing: string | null = trie.child(node, letter);
        const child: string = existing ?? trie.addChild(node, shown(prefix), letter);
        const quiet = i >= STEPS && i < text.length - 1;
        if (i === STEPS && quiet) yield frame(9, `The next ${text.length - 1 - STEPS} letters go exactly the same way, so skip ahead to the last one`);
        word.pointer('i', i).mark(i, 'active');
        trie.pointer('node', child).mark(child, 'active');
        if (existing !== null) {
          reused = true;
          if (!quiet) yield frame(14, `${Name(node)} already has an edge for "${letter}", left by an earlier word, so reuse "${shown(prefix)}" instead of building a copy`);
        } else {
          const insight: boolean = !branched && reused;
          branched ||= insight;
          if (!quiet) {
            yield frame(
              12,
              insight
                ? `The shared beginning "${shown(text.slice(0, i))}" cost nothing new. There is no edge for "${letter}" below it yet, so the two paths split here: create "${shown(prefix)}"`
                : `${Name(node)} has no edge for "${letter}" yet, so create the node "${shown(prefix)}"`,
              insight ? 'insight' : undefined,
            );
          }
        }
        word.keep(i, 'done');
        node = child;
      }
      const again = ends.has(node);
      ends.add(node);
      trie.keep(node, 'found').mark(node, 'found');
      vars.set('words stored', ends.size).mark('words stored', again ? 'compare' : 'active');
      yield frame(
        16,
        again
          ? `${quoted(text)} was already marked as a word, so inserting it again changes nothing`
          : `Mark ${name(node)} as the end of a word. Without this flag, the path would only prove that ${quoted(text)} is a prefix.`,
      );
      out.push(null);
    } else {
      yield frame(op === 'search' ? 20 : 25, `${op}(${quoted(text)}): walk the letters from the root without creating anything`);
      for (let i = 0; i < text.length; i++) {
        const letter = text[i];
        const child: string | null = trie.child(node!, letter);
        word.pointer('i', i);
        if (child === null) {
          word.mark(i, 'bad');
          trie.mark(node!, 'bad');
          yield frame(33, `${Name(node!)} has no edge for "${letter}", so no stored word starts with ${quoted(text.slice(0, i + 1))}. walk gives up and returns null.`);
          node = null;
          break;
        }
        node = child;
        word.keep(i, 'done').mark(i, 'active');
        trie.pointer('node', node).mark(node, 'active');
        if (i === STEPS && i < text.length - 1) yield frame(30, `The next ${text.length - 1 - STEPS} letters go exactly the same way, so skip ahead to the last one`);
        if (i < STEPS || i === text.length - 1) yield frame(31, `Follow the "${letter}" edge down to "${shown(text.slice(0, i + 1))}"`);
      }

      let answer: boolean;
      if (op === 'search') {
        answer = node !== null && ends.has(node);
        if (node === null) {
          yield frame(21, `walk returned null, so ${quoted(text)} was never inserted: search returns false`);
        } else if (answer) {
          trie.mark(node, 'found');
          yield frame(21, `The path ends on a node flagged as a word end, so ${quoted(text)} was inserted: true`);
        } else {
          trie.mark(node, 'bad');
          yield frame(21, `The path exists, but ${name(node)} carries no word-end flag. It only marks the beginning of a longer word, so search returns false.`);
        }
      } else {
        answer = node !== null;
        if (node !== null) trie.mark(node, 'found');
        yield frame(
          25,
          answer
            ? `walk reached ${name(node!)}. A node only exists because some inserted word passes through it, so startsWith returns true.`
            : `walk returned null: no inserted word passes through ${quoted(text)}, so startsWith returns false`,
        );
      }
      vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
      out.push(answer);
    }
    calls.shift();
  }

  word.pointer('i', null);
  trie.pointer('node', null);
  yield v.frame(null, `All calls answered. Each one cost time proportional to its own length, no matter how many words are stored.`);
  return out;
};

export default trace;
