import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const DRAWN = 40;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const listOf = (items: string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ beginWord: string; endWord: string; wordList: string[] }> = function* ({ beginWord, endWord, wordList }, v) {
  const graph = v.graph('words  (an edge appears when changing one letter hits a word)');
  const letters = v.array('letters  (the word being changed)', [], { style: 'chars' });
  const queue = v.queue('queue');
  const vars = v.vars();
  const set = v.set('unvisited  (hash set of list words not queued yet)');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  const small = wordList.length < DRAWN;
  const unvisited = new Set<string>(wordList);
  if (small) {
    graph.node(beginWord);
    for (const w of wordList) graph.node(w);
    graph.pointer('begin', beginWord);
    for (const w of unvisited) set.add(w);
  }
  if (!unvisited.has(endWord)) {
    yield v.frame(4, `Put the list words in a hash set. Every word after ${beginWord} must come from it, including the last one, but ${endWord} isn't there.`);
    yield v.frame(5, `No ladder can end at ${endWord}: return 0 without searching.`);
    return 0;
  }
  if (small) graph.pointer('end', endWord);
  yield v.frame(
    4,
    `Put the ${wordList.length} list words in a hash set. ${endWord} is in it, so a ladder may exist. A word leaves the set when it is queued, so the set also means "not visited yet".`,
  );

  const hadBegin = unvisited.delete(beginWord);
  if (small && hadBegin) set.delete(beginWord);
  const pending: string[] = [beginWord];
  queue.push(beginWord);
  if (small) graph.keep(beginWord, 'compare').badge(beginWord, 'len 1');
  let length = 1;
  let lookups = 0;
  let misses = 0;
  let taken = 0;
  vars.set('length', length).set('lookups', 0).set('misses', 0);
  yield v.frame(
    10,
    `${hadBegin ? `${beginWord} is in the list, so remove it from the set: it must never be queued again. ` : ''}Start a breadth-first search at ${beginWord} with length = 1.`,
  );

  const summary = () =>
    `That took ${lookups} lookups, ${misses} of them misses: 26 candidates for every letter of the ${taken} word${taken === 1 ? '' : 's'} taken. Wildcard buckets need one lookup per letter instead of 26.`;
  const skipped = () => (budget < 0 ? 'The animation skipped some steps, which repeat the same pattern. ' : '');

  while (pending.length > 0) {
    for (let size = pending.length; size > 0; size--) {
      const word = pending.shift()!;
      queue.shift();
      if (small) graph.keep(word, 'done').pointer('word', word);
      letters.setAll(word.split('')).pointer('i', null);
      if (word === endWord) {
        if (small) graph.keep(word, 'found');
        vars.mark('length', 'found').mark('misses', 'bad');
        yield v.frame(
          15,
          `${skipped()}Take ${word}: it is the end word. The search hands out words level by level, so nothing shorter was possible: return ${length}. ${summary()}`,
        );
        return length;
      }
      taken++;
      if (live()) {
        if (small) graph.mark(word, 'active');
        yield v.frame(
          17,
          `Take ${word}. Its neighbours are hiding among the 26 × ${word.length} = ${26 * word.length} strings you get by changing one letter, so build and look up every one of them.`,
        );
      }

      for (let i = 0; i < word.length; i++) {
        const hits: string[] = [];
        for (const c of ALPHABET) {
          const next = word.slice(0, i) + c + word.slice(i + 1);
          lookups++;
          if (unvisited.delete(next)) {
            pending.push(next);
            queue.push(next);
            hits.push(next);
            if (small) {
              set.delete(next);
              graph.edge(word, next).keepEdge(word, next, 'found').keep(next, 'compare').badge(next, `len ${length + 1}`);
            }
          } else {
            misses++;
          }
        }
        vars.set('lookups', lookups).set('misses', misses);
        if (!live()) continue;
        letters.set(i, 'a–z').pointer('i', i).mark(i, 'active');
        vars.mark('lookups', 'active').mark('misses', 'bad');
        if (small) {
          graph.mark(word, 'active');
          if (hits.length > 0) graph.mark(hits, 'found');
        }
        const first = word.slice(0, i) + 'a' + word.slice(i + 1);
        const second = word.slice(0, i) + 'b' + word.slice(i + 1);
        const last = word.slice(0, i) + 'z' + word.slice(i + 1);
        const tried = `Position ${i}: try ${first}, ${second}, …, ${last}, 26 lookups.`;
        const note =
          hits.length > 0
            ? `${tried} ${listOf(hits)} ${hits.length === 1 ? 'is' : 'are'} still in the set: remove ${hits.length === 1 ? 'it' : 'them'} and queue ${hits.length === 1 ? 'it' : 'them'} with length ${length + 1}. The other ${26 - hits.length} strings are misses.`
            : `${tried} None of them is still in the set, so all 26 are misses.`;
        yield v.frame(hits.length > 0 ? 24 : 23, note);
        letters.set(i, word[i]);
      }
      letters.pointer('i', null);
    }
    length++;
    vars.set('length', length);
    if (pending.length > 0 && live()) {
      vars.mark('length', 'active');
      yield v.frame(
        30,
        `That level is finished. Every word now in the queue is ${length - 1} change${length - 1 === 1 ? '' : 's'} from ${beginWord}, so length becomes ${length}.`,
      );
    }
  }

  if (small) graph.pointer('word', null).keep(endWord, 'bad');
  vars.mark('misses', 'bad');
  yield v.frame(32, `${skipped()}The queue is empty and ${endWord} was never reached: return 0. ${summary()}`);
  return 0;
};

export default trace;
