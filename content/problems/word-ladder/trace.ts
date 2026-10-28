import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const DRAWN = 40;

const patternOf = (word: string, i: number) => word.slice(0, i) + '*' + word.slice(i + 1);
const listOf = (words: string[]) => (words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`);

function sharedPattern(a: string, b: string): string | null {
  let at = -1;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    if (at >= 0) return null;
    at = i;
  }
  return at < 0 ? null : patternOf(a, at);
}

const trace: TraceFn<{ beginWord: string; endWord: string; wordList: string[] }> = function* ({ beginWord, endWord, wordList }, v) {
  const graph = v.graph('words  (an edge joins two words one letter apart and shows the pattern they share)');
  const queue = v.queue('queue');
  const vars = v.vars();
  const buckets = v.map('buckets  (pattern → words that fit it)');
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  const words = [beginWord, ...wordList.filter((w) => w !== beginWord)];
  const small = words.length <= DRAWN;
  if (small) {
    for (const w of words) graph.node(w);
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j < words.length; j++) {
        const shared = sharedPattern(words[i], words[j]);
        if (shared) graph.edge(words[i], words[j], shared);
      }
    }
  }
  graph.pointer('begin', beginWord);

  if (!wordList.includes(endWord)) {
    yield* show(3, `Every word after ${beginWord} must come from the list, including the last one. Is ${endWord} in the list?`);
    yield v.frame(4, `${endWord} is not in the word list, so no ladder can end there: return 0 without searching.`);
    return 0;
  }
  graph.pointer('end', endWord);
  yield* show(
    3,
    `${endWord} is in the list, so a ladder may exist. To find a word's neighbours without comparing it with every other word, first file each word under its wildcard patterns.`,
  );

  const table = new Map<string, string[]>();
  for (const word of wordList) {
    const keys: string[] = [];
    for (let i = 0; i < word.length; i++) {
      const key = patternOf(word, i);
      const bucket = table.get(key) ?? [];
      bucket.push(word);
      table.set(key, bucket);
      keys.push(key);
      if (small) buckets.set(key, [...bucket]).mark(key, 'active');
    }
    graph.mark(word, 'active');
    yield* show(37, `${word} fits ${listOf(keys)}: add it to ${keys.length === 1 ? 'that bucket' : `each of those ${keys.length} buckets`}`);
  }
  yield* show(
    6,
    'Words in the same bucket agree everywhere except at the *, so any two of them are exactly one letter apart. Each bucket is a ready-made list of neighbours.',
  );

  const visited = new Set<string>([beginWord]);
  const pending: string[] = [beginWord];
  queue.push(beginWord);
  graph.keep(beginWord, 'compare').badge(beginWord, 'len 1');
  let length = 1;
  vars.set('length', length);
  yield* show(10, `Start a breadth-first search at ${beginWord}. A ladder that stops here has 1 word, so length = 1.`);

  let labelled = false;
  let dropExplained = false;
  while (pending.length > 0) {
    for (let size = pending.length; size > 0; size--) {
      const word = pending.shift()!;
      queue.shift();
      graph.keep(word, 'done').mark(word, 'active').pointer('word', word);
      if (word === endWord) {
        graph.keep(word, 'found');
        vars.mark('length', 'found');
        yield v.frame(
          16,
          `Take ${word}: it is the end word. The search hands out words level by level, so nothing shorter was possible: return ${length}.`,
        );
        return length;
      }
      yield* show(15, `Take ${word} (a ladder of ${length} word${length === 1 ? '' : 's'} reaches it). It isn't ${endWord}, so look up each of its patterns.`);

      for (let i = 0; i < word.length; i++) {
        const key = patternOf(word, i);
        const bucket = table.get(key);
        if (!bucket) continue;
        const added: string[] = [];
        for (const next of bucket) {
          if (visited.has(next)) continue;
          visited.add(next);
          pending.push(next);
          queue.push(next);
          added.push(next);
          graph.keep(next, 'compare').badge(next, `len ${length + 1}`).keepEdge(word, next, 'found');
        }
        const old = bucket.filter((w) => !added.includes(w));
        if (small) buckets.mark(key, 'active');
        graph.mark(word, 'active');
        if (added.length > 0) graph.mark(added, 'found');
        const insight: boolean = !labelled && added.length > 0;
        if (insight) labelled = true;
        const drop = dropExplained ? '' : ' Then drop the bucket: every word in it is visited now, so nobody needs it again.';
        dropExplained = true;
        let note: string;
        if (insight) {
          note = `${key} holds every list word that matches it, so ${listOf(added)} ${added.length === 1 ? 'is' : 'are'} one letter from ${word}, found without comparing ${word} to the whole list. Mark ${added.length === 1 ? 'it' : 'them'} visited and queue ${added.length === 1 ? 'it' : 'them'} with length ${length + 1}.${drop}`;
        } else if (added.length > 0) {
          note = `${key}: ${listOf(added)} ${added.length === 1 ? 'is' : 'are'} new, so queue ${added.length === 1 ? 'it' : 'them'} with length ${length + 1}${old.length > 0 ? `; ${listOf(old)} ${old.length === 1 ? 'was' : 'were'} already seen` : ''}.${drop}`;
        } else if (old.length === 1 && old[0] === word) {
          note = `${key}: only ${word} itself fits, so nothing new.${drop}`;
        } else {
          note = `${key}: ${listOf(old)} ${old.length === 1 ? 'was' : 'were'} already seen, so nothing new.${drop}`;
        }
        yield* show(added.length > 0 ? 22 : 21, note, insight ? 'insight' : undefined);
        table.delete(key);
        if (small) buckets.delete(key);
      }
    }
    length++;
    vars.set('length', length).mark('length', 'active');
    if (pending.length > 0) {
      yield* show(
        28,
        `That level is finished. Every word now in the queue is ${length - 1} change${length - 1 === 1 ? '' : 's'} from ${beginWord}, so length becomes ${length}.`,
      );
    }
  }

  graph.pointer('word', null);
  if (small) graph.keep(endWord, 'bad');
  yield v.frame(30, `The queue is empty and ${endWord} was never reached: no chain of one-letter changes connects the two words. Return 0.`);
  return 0;
};

export default trace;
