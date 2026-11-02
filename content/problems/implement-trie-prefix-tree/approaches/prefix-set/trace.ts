import type { TraceFn } from '@viz';

const STEPS = 8;
const LIMIT = 1500;
const quoted = (text: string) => (text.length <= 12 ? `"${text}"` : `"${text.slice(0, 10)}…"`);
const chip = (text: string) => (text.length <= 12 ? text : `${text.slice(0, 6)}…${text.slice(-3)} (${text.length})`);

const trace: TraceFn<{ ops: string[]; args: string[][] }> = function* ({ ops, args }, v) {
  const calls = v.queue('calls  (front = running now)');
  const vars = v.vars();
  const word = v.array('argument', [], { style: 'chars' });
  const wordSet = v.set('words');
  const prefixSet = v.set('prefixes  (every beginning of every word)');
  const words = new Set<string>();
  const prefixes = new Set<string>();
  const out: (boolean | null)[] = [null];
  let built = 0;
  let frames = 0;
  let explainedRepeat = false;

  ops.forEach((op, k) => calls.push(k === 0 ? 'new Trie()' : `${op}(${quoted(args[k][0])})`));
  const frame = (line: number, note: string) => {
    frames++;
    calls.mark(0, 'active');
    return v.frame(line, note);
  };

  vars.set('prefix letters built', 0);
  yield frame(3, 'Two hash sets: one for whole words, one for every prefix of every word. Both queries will be single lookups.');
  calls.shift();

  for (let k = 1; k < ops.length; k++) {
    const op = ops[k];
    const text = args[k][0];
    const quiet = frames >= LIMIT;
    word.keep([...word.values.keys()], null).setAll(text.split('')).range(null);

    if (op === 'insert') {
      const again = words.has(text);
      words.add(text);
      wordSet.add(chip(text)).mark(chip(text), again ? 'compare' : 'active');
      if (!quiet) {
        yield frame(
          9,
          again
            ? `${quoted(text)} is already a stored word, but the loop below still rebuilds all of its prefixes`
            : `insert(${quoted(text)}): store the whole word, so search can find it`,
        );
      }
      for (let end = 1; end <= text.length; end++) {
        const prefix = text.slice(0, end);
        const fresh = !prefixes.has(prefix);
        prefixes.add(prefix);
        built += end;
        const show = !quiet && (end <= STEPS || end === text.length);
        if (!show) {
          prefixSet.add(chip(prefix));
          continue;
        }
        if (end === text.length && end > STEPS + 1) {
          yield frame(10, `The next ${text.length - 1 - STEPS} prefixes go the same way, each one letter longer than the last`);
        }
        word.range(0, end - 1).mark(end - 1, 'active');
        prefixSet.add(chip(prefix)).mark(chip(prefix), fresh ? 'active' : 'compare');
        vars.set('prefix letters built', built).mark('prefix letters built', 'active');
        const repeat: boolean = !fresh && !explainedRepeat;
        explainedRepeat ||= repeat;
        yield frame(
          11,
          fresh
            ? `Build the ${end}-letter prefix ${quoted(prefix)} and add it to the set`
            : repeat
              ? `${quoted(prefix)} is already in the set from an earlier word. The string was built anyway, then thrown away: nothing is shared between words.`
              : `${quoted(prefix)} is already there; building it was wasted work`,
        );
      }
      word.range(null);
      out.push(null);
    } else if (op === 'search') {
      const answer = words.has(text);
      if (answer) wordSet.mark(chip(text), 'found');
      vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
      if (!quiet) {
        yield frame(
          16,
          answer
            ? `search(${quoted(text)}): ${quoted(text)} is in the word set, so true`
            : prefixes.has(text)
              ? `search(${quoted(text)}): ${quoted(text)} is only a prefix of a stored word, not a word itself, so false`
              : `search(${quoted(text)}): not in the word set, so false`,
        );
      }
      out.push(answer);
    } else {
      const answer = prefixes.has(text);
      if (answer) prefixSet.mark(chip(text), 'found');
      vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
      if (!quiet) {
        yield frame(
          20,
          answer
            ? `startsWith(${quoted(text)}): one lookup finds it among the prefixes, so true`
            : `startsWith(${quoted(text)}): no stored word begins this way, so it is not in the prefix set: false`,
        );
      }
      out.push(answer);
    }
    calls.shift();
  }

  vars.mark('prefix letters built', 'active');
  const skipped = frames >= LIMIT ? 'The animation skipped the later calls. ' : '';
  yield v.frame(
    null,
    `${skipped}Every query was one lookup, but inserts built ${built} prefix letters for ${prefixes.size} stored prefixes. A word of L letters builds L(L + 1)/2 letters: about 2·10⁶ for L = 2000.`,
  );
  return out;
};

export default trace;
