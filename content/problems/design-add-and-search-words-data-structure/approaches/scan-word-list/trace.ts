import type { TraceFn } from '@viz';

const LIMIT = 1500;
const quoted = (text: string) => (text.length <= 12 ? `"${text}"` : `"${text.slice(0, 10)}…"`);
const plural = (count: number, word: string) => `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;

interface TrieNode {
  next: Map<string, TrieNode>;
  end: boolean;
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

const trace: TraceFn<{ ops: string[]; args: string[][] }> = function* ({ ops, args }, v) {
  const calls = v.queue('calls  (front = running now)');
  const vars = v.vars();
  const pattern = v.array('argument', [], { style: 'chars' });
  const list = v.array('words  (the ArrayList)', []);
  const stored = v.array('stored word being compared', [], { style: 'chars' });
  const words: string[] = [];
  const out: (boolean | null)[] = [null];
  const root: TrieNode = { next: new Map(), end: false };
  const trie = { visits: 0 };
  let checked = 0;
  let letters = 0;
  let frames = 0;
  let explainedLength = false;

  ops.forEach((op, k) => calls.push(k === 0 ? 'new WordDictionary()' : `${op}(${quoted(args[k][0])})`));
  const frame = (line: number, note: string) => {
    frames++;
    calls.mark(0, 'active');
    vars.set('words checked', checked).set('letters compared', letters);
    return v.frame(line, note);
  };

  vars.set('words stored', 0).set('words checked', 0).set('letters compared', 0);
  yield frame(2, 'The dictionary is a plain list of words. Adding is instant, but nothing in a list can find the words that fit a pattern without looking at them.');
  calls.shift();

  for (let k = 1; k < ops.length; k++) {
    const text = args[k][0];
    const quiet = frames >= LIMIT;
    pattern.keep([...pattern.values.keys()], null).setAll(text.split('')).pointer('i', null);
    stored.setAll([]);
    list.pointer('stored', null);

    if (ops[k] === 'addWord') {
      words.push(text);
      let node = root;
      for (const letter of text) {
        if (!node.next.has(letter)) node.next.set(letter, { next: new Map(), end: false });
        node = node.next.get(letter)!;
      }
      node.end = true;
      list.push(quoted(text)).mark(words.length - 1, 'active');
      vars.set('words stored', words.length).mark('words stored', 'active');
      const again = words.indexOf(text) < words.length - 1;
      if (!quiet) {
        yield frame(
          8,
          again
            ? `addWord(${quoted(text)}): append it, even though it is already in the list. A second copy never changes an answer; it only makes later scans longer.`
            : `addWord(${quoted(text)}): append it to the end of the list`,
        );
      }
      out.push(null);
      calls.shift();
      continue;
    }

    const dots = text.split('').filter((c) => c === '.').length;
    trieVisits(root, text, 0, trie);
    if (!quiet) {
      yield frame(
        12,
        words.length === 0
          ? `search(${quoted(text)}): the list is empty, so the loop has nothing to look at`
          : `search(${quoted(text)}): ${dots ? 'a pattern with dots' : 'even a plain word'} can't be looked up in a list, so compare it with every stored word in turn`,
      );
    }
    let answer = false;
    for (let w = 0; w < words.length; w++) {
      const word = words[w];
      checked++;
      list.pointer('stored', w);
      stored.setAll(word.split(''));
      if (word.length !== text.length) {
        list.mark(w, 'bad');
        const note = explainedLength
          ? `${quoted(word)} has ${word.length} letters, not ${text.length}: skip it`
          : `${quoted(word)} has ${plural(word.length, 'letter')} but the pattern has ${text.length}. A dot stands for exactly one letter, so lengths must match: return false.`;
        explainedLength = true;
        if (!quiet) yield frame(22, note);
        continue;
      }
      let wrong = -1;
      for (let i = 0; i < text.length; i++) {
        letters++;
        if (text[i] !== '.' && text[i] !== word[i]) {
          wrong = i;
          break;
        }
      }
      const upto = wrong < 0 ? text.length : wrong;
      for (let i = 0; i < upto; i++) {
        stored.mark(i, 'found');
        pattern.mark(i, text[i] === '.' ? 'compare' : 'found');
      }
      if (wrong >= 0) {
        stored.mark(wrong, 'bad');
        pattern.mark(wrong, 'bad').pointer('i', wrong);
        list.mark(w, 'bad');
        if (!quiet) {
          yield frame(
            27,
            `Compare with ${quoted(word)}: position ${wrong} must be '${text[wrong]}', but ${quoted(word)} has '${word[wrong]}', so it doesn't fit${wrong > 0 ? ` (the first ${wrong === 1 ? 'position matched' : `${wrong} positions matched`})` : ''}`,
          );
        }
        continue;
      }
      list.mark(w, 'found');
      pattern.pointer('i', null);
      if (!quiet) {
        yield frame(
          30,
          `Compare with ${quoted(word)}: every fixed letter agrees${dots ? ` and each dot takes whatever letter is there` : ''}, so it fits: return true after checking ${plural(w + 1, 'word')}`,
        );
      }
      answer = true;
      break;
    }
    list.pointer('stored', null);
    vars.set('returned', answer).mark('returned', answer ? 'found' : 'bad');
    if (!answer) {
      stored.setAll([]);
      vars.mark('words checked', 'active');
      if (!quiet && words.length > 0) {
        yield frame(17, `No stored word fits ${quoted(text)}. Return false, but only after checking ${words.length === 1 ? 'the only stored word' : `all ${words.length} stored words`}.`);
      }
    }
    out.push(answer);
    calls.shift();
  }

  vars.mark('words checked', 'active');
  const skipped = frames >= LIMIT ? 'The animation skipped the later calls. ' : '';
  yield v.frame(
    null,
    `${skipped}All calls answered after checking ${plural(checked, 'stored word')}; the trie answers the same searches by visiting ${plural(trie.visits, 'node')}. A search that misses checks every word, so the stress test's 4·10⁴ searches over 4·10⁴ words make about 1.6·10⁹ checks.`,
  );
  return out;
};

export default trace;
