import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const DRAWN = 40;
const listOf = (items: (string | number)[]) =>
  items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

function compare(a: string, b: string) {
  let differences = 0;
  let checks = 0;
  const at: number[] = [];
  for (let i = 0; i < a.length && differences <= 1; i++) {
    checks++;
    if (a[i] !== b[i]) {
      differences++;
      at.push(i);
    }
  }
  return { one: differences === 1, checks, at };
}

const trace: TraceFn<{ beginWord: string; endWord: string; wordList: string[] }> = function* ({ beginWord, endWord, wordList }, v) {
  const graph = v.graph('words  (an edge appears when a comparison finds two neighbours)');
  const list = v.array('wordList  (read in full for every word taken)', wordList);
  const queue = v.queue('queue');
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  const small = wordList.length < DRAWN;
  if (small) {
    graph.node(beginWord);
    for (const w of wordList) graph.node(w);
    graph.pointer('begin', beginWord);
  }

  if (!wordList.includes(endWord)) {
    yield v.frame(3, `Every word after ${beginWord} must come from the list, including the last one. Is ${endWord} in the list?`);
    yield v.frame(4, `${endWord} is not in the word list, so no ladder can end there: return 0 without searching.`);
    return 0;
  }
  if (small) graph.pointer('end', endWord);
  yield v.frame(
    3,
    `${endWord} is in the list, so a ladder may exist. There is no neighbour index here: a word's neighbours are found by comparing it with every word in the list.`,
  );

  const visited = new Set<string>([beginWord]);
  const pending: string[] = [beginWord];
  queue.push(beginWord);
  if (small) graph.keep(beginWord, 'compare').badge(beginWord, 'len 1');
  if (wordList.includes(beginWord)) list.keep(wordList.indexOf(beginWord), 'done');
  let length = 1;
  let comparisons = 0;
  let letterChecks = 0;
  let taken = 0;
  vars.set('length', length).set('comparisons', 0).set('letter checks', 0);
  yield v.frame(10, `Start a breadth-first search at ${beginWord}. A ladder that stops here has 1 word, so length = 1.`);

  const summary = () =>
    `That took ${comparisons} comparison${comparisons === 1 ? '' : 's'} (${letterChecks} letter checks): each of the ${taken} word${taken === 1 ? '' : 's'} taken was compared with all ${wordList.length} list words. With 5·10⁴ reachable words that is about 2.5·10⁹ comparisons.`;
  const skipped = () => (budget < 0 ? 'The animation skipped some comparisons, which repeat the same pattern. ' : '');

  while (pending.length > 0) {
    for (let size = pending.length; size > 0; size--) {
      const word = pending.shift()!;
      queue.shift();
      if (small) graph.keep(word, 'done').pointer('word', word);
      if (word === endWord) {
        if (small) graph.keep(word, 'found');
        vars.mark('length', 'found').mark('comparisons', 'active');
        yield v.frame(
          15,
          `${skipped()}Take ${word}: it is the end word. The search hands out words level by level, so nothing shorter was possible: return ${length}. ${summary()}`,
        );
        return length;
      }
      taken++;
      if (live()) {
        if (small) graph.mark(word, 'active');
        yield v.frame(13, `Take ${word} (a ladder of ${length} word${length === 1 ? '' : 's'} reaches it). To find its neighbours, compare it with all ${wordList.length} list words.`);
      }

      for (let k = 0; k < wordList.length; k++) {
        const next = wordList[k];
        const result = compare(word, next);
        comparisons++;
        letterChecks += result.checks;
        const added = result.one && !visited.has(next);
        if (added) {
          visited.add(next);
          pending.push(next);
          queue.push(next);
          list.keep(k, 'done');
        }
        if (small && result.one) {
          graph.edge(word, next);
          if (added) graph.keep(next, 'compare').badge(next, `len ${length + 1}`).keepEdge(word, next, 'found');
        }
        vars.set('comparisons', comparisons).set('letter checks', letterChecks);
        if (!live()) continue;
        list.pointer('next', k).mark(k, added ? 'found' : result.one ? 'compare' : 'bad');
        vars.mark('comparisons', 'active');
        if (small) {
          graph.mark(word, 'active');
          graph.mark(next, added ? 'found' : result.one ? 'compare' : 'bad');
        }
        let note: string;
        if (next === word) {
          note = `${word} vs ${next}: the same word, 0 differences, so not a neighbour.`;
        } else if (result.one) {
          const i = result.at[0];
          note = `${word} vs ${next}: they differ only at position ${i} (${word[i]} vs ${next[i]}), so they are neighbours. `;
          note += added ? `${next} is new: mark it visited and queue it with length ${length + 1}.` : `But ${next} is already visited.`;
        } else {
          note = `${word} vs ${next}: they differ at positions ${listOf(result.at)}, so not neighbours. Stop after ${result.checks} letter check${result.checks === 1 ? '' : 's'}, all wasted.`;
        }
        yield v.frame(added ? 19 : 18, note);
      }
      list.pointer('next', null);
    }
    length++;
    vars.set('length', length);
    if (pending.length > 0 && live()) {
      vars.mark('length', 'active');
      yield v.frame(
        23,
        `That level is finished. Every word now in the queue is ${length - 1} change${length - 1 === 1 ? '' : 's'} from ${beginWord}, so length becomes ${length}.`,
      );
    }
  }

  if (small) graph.pointer('word', null).keep(endWord, 'bad');
  vars.mark('comparisons', 'active');
  yield v.frame(25, `${skipped()}The queue is empty and ${endWord} was never reached: return 0. ${summary()}`);
  return 0;
};

export default trace;
