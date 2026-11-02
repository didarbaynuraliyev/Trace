import type { TraceFn } from '@viz';

const LIMIT = 1500;
const quoted = (text: string) => (text.length <= 12 ? `"${text}"` : `"${text.slice(0, 10)}…"`);

function javaHash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return h;
}

function iterationOrder(inserted: string[]): string[] {
  let capacity = 16;
  while (inserted.length > capacity * 0.75) capacity *= 2;
  const bucket = (text: string) => {
    const h = javaHash(text);
    return (h ^ (h >>> 16)) & (capacity - 1);
  };
  return inserted
    .map((text, order) => ({ text, order, slot: bucket(text) }))
    .sort((a, b) => a.slot - b.slot || a.order - b.order)
    .map((entry) => entry.text);
}

const trace: TraceFn<{ ops: string[]; args: string[][] }> = function* ({ ops, args }, v) {
  const calls = v.queue('calls  (front = running now)');
  const vars = v.vars();
  const list = v.array('words  (the HashSet, in iteration order)', []);
  const words = new Set<string>();
  const inserted: string[] = [];
  const out: (boolean | null)[] = [null];
  let checked = 0;
  let frames = 0;
  let explainedOrder = false;

  ops.forEach((op, k) => calls.push(k === 0 ? 'new Trie()' : `${op}(${quoted(args[k][0])})`));
  const frame = (line: number, note: string) => {
    frames++;
    calls.mark(0, 'active');
    return v.frame(line, note);
  };

  vars.set('words stored', 0).set('words checked', 0);
  yield frame(2, 'The words go into a plain HashSet. It answers "is this exact word here?" in O(1), but it knows nothing about prefixes.');
  calls.shift();

  for (let k = 1; k < ops.length; k++) {
    const op = ops[k];
    const text = args[k][0];
    const quiet = frames >= LIMIT;

    if (op === 'insert') {
      const again = words.has(text);
      if (!again) {
        words.add(text);
        inserted.push(text);
      }
      const order = iterationOrder(inserted);
      const at = order.indexOf(text);
      list.setAll(order.map(quoted)).mark(at, again ? 'compare' : 'active');
      vars.set('words stored', words.size).mark('words stored', again ? 'compare' : 'active');
      const reordered: boolean = !again && !explainedOrder && at < order.length - 1;
      explainedOrder ||= reordered;
      if (!quiet) {
        yield frame(
          8,
          again
            ? `${quoted(text)} is already in the set, so add() changes nothing`
            : reordered
              ? `insert(${quoted(text)}): add the whole word. It lands before ${quoted(order[at + 1])}: a HashSet orders words by their hash codes, and startsWith will scan them in that order.`
              : `insert(${quoted(text)}): add the whole word to the set`,
        );
      }
      out.push(null);
    } else if (op === 'search') {
      const answer = words.has(text);
      const order = iterationOrder(inserted);
      if (answer) list.mark(order.indexOf(text), 'found');
      vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
      if (!quiet) {
        yield frame(
          12,
          answer
            ? `search(${quoted(text)}): one hash lookup finds the exact word, so true`
            : `search(${quoted(text)}): one hash lookup, and the exact word is not there, so false`,
        );
      }
      out.push(answer);
    } else {
      const order = iterationOrder(inserted);
      vars.set('prefix', quoted(text));
      if (!quiet) {
        yield frame(
          16,
          order.length === 0
            ? `startsWith(${quoted(text)}): the set is empty, so the loop has nothing to look at`
            : `startsWith(${quoted(text)}): a hash set can't look up a prefix, so walk through the stored words one by one`,
        );
      }
      let answer = false;
      for (let i = 0; i < order.length; i++) {
        checked++;
        const word = order[i];
        const match = word.startsWith(text);
        list.pointer('word', i).mark(i, match ? 'found' : 'compare');
        vars.set('words checked', checked).mark('words checked', 'active');
        if (match) {
          if (!quiet) yield frame(17, `${quoted(word)} starts with ${quoted(text)}: found a match after ${i + 1} word${i === 0 ? '' : 's'}`);
          answer = true;
          break;
        }
        if (!quiet) yield frame(17, `${quoted(word)} does not start with ${quoted(text)}, so try the next word`);
      }
      list.pointer('word', null);
      vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
      if (!quiet) {
        yield frame(
          answer ? 18 : 21,
          answer
            ? 'Return true'
            : `No stored word starts with ${quoted(text)}. Return false, but only after checking all ${order.length} word${order.length === 1 ? '' : 's'}.`,
        );
      }
      out.push(answer);
    }
    calls.shift();
  }

  vars.mark('words checked', 'active');
  const skipped = frames >= LIMIT ? 'The animation skipped the later calls. ' : '';
  yield v.frame(
    null,
    `${skipped}All calls answered. startsWith checked ${checked} word${checked === 1 ? '' : 's'} in total. A miss always checks every stored word, so with 5·10⁴ words each miss costs 5·10⁴ comparisons.`,
  );
  return out;
};

export default trace;
