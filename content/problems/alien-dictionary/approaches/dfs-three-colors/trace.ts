import type { Frame, TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const VISITING = 1;
const DONE = 2;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);
const code = (ch: string) => ch.charCodeAt(0) - 97;
const listOf = (items: string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ words: string[] }> = function* ({ words }, v) {
  const list = v.array('words', words);
  const upper = v.array('words[i]', [], { style: 'chars' });
  const lower = v.array('words[i + 1]', [], { style: 'chars' });
  const graph = v.graph('rules  (x → y: x comes before y, badge = state)', { directed: true });
  const calls = v.stack('call stack  (the current path)');
  const finished = v.array('finished  (letters in the order they are done)', [], { style: 'chars' });
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  const used = new Set(words.join(''));
  const letters = [...ALPHABET].filter((ch) => used.has(ch));
  const before = Array.from({ length: 26 }, () => new Array<boolean>(26).fill(false));
  let labelled = false;

  for (const ch of letters) graph.node(ch);
  yield v.frame(
    9,
    `The words use ${letters.length} letter${letters.length === 1 ? '' : 's'}: ${letters.join(', ')}. Collect the same rules as Kahn's algorithm, one per neighbouring pair at most, but order them with a depth-first search.`,
  );

  for (let i = 0; i + 1 < words.length; i++) {
    const a = words[i];
    const b = words[i + 1];
    let j = 0;
    while (j < a.length && j < b.length && a[j] === b[j]) j++;
    const showPair = () => {
      list.pointer('i', i).mark(i, 'active').mark(i + 1, 'compare');
      upper.setAll(a.split('')).range(j > 0 ? 0 : null, j - 1).pointer('j', j < a.length ? j : null);
      lower.setAll(b.split('')).range(j > 0 ? 0 : null, j - 1).pointer('j', j < b.length ? j : null);
    };
    const shared = j > 0 ? `The words agree on "${a.slice(0, j)}". ` : '';
    if (j === a.length || j === b.length) {
      if (a.length > b.length) {
        showPair();
        upper.mark(span(j, a.length), 'bad');
        list.mark(i, 'bad').mark(i + 1, 'bad');
        yield v.frame(
          19,
          `"${b}" is the start of "${a}" but is listed after it. In every alphabet a word comes before its longer extensions, so no order fits: return "".`,
        );
        return '';
      }
      if (live()) {
        showPair();
        yield v.frame(17, a === b ? `"${a}" appears twice in a row: that reveals nothing` : `${shared}"${a}" simply ends first, which is fine in any alphabet: no rule`);
      }
      continue;
    }
    const x = a[j];
    const y = b[j];
    const known = before[code(x)][code(y)];
    before[code(x)][code(y)] = true;
    graph.edge(x, y);
    if (!live()) continue;
    showPair();
    upper.mark(j, 'active').mark(span(j + 1, a.length), 'muted');
    lower.mark(j, 'compare').mark(span(j + 1, b.length), 'muted');
    graph.markEdge(x, y, 'active').mark(x, 'active').mark(y, 'compare');
    yield v.frame(
      22,
      known
        ? `${shared}The first difference is ${x} vs ${y}, and the rule ${x} → ${y} is already known. Setting it again changes nothing: with no in-degrees to count, a repeated rule is harmless.`
        : `${shared}The first difference is ${x} vs ${y}, so ${x} comes before ${y}.`,
    );
  }
  list.pointer('i', null);
  upper.pointer('j', null).range(null);
  lower.pointer('j', null).range(null);

  const state = new Array<number>(26).fill(0);
  const done: string[] = [];
  const path: string[] = [];
  if (live()) {
    yield v.frame(
      28,
      'Every rule is in the graph. Search depth-first from each letter in turn. A letter is done once every letter that must come after it is done, so the done order runs from the back of the alphabet to the front.',
    );
  }

  function* hasCycle(c: string, from: string | null): Generator<Frame, boolean, void> {
    calls.push(`hasCycle(${c})`);
    const top = calls.length - 1;
    if (state[code(c)] === VISITING) {
      const cycle = path.slice(path.indexOf(c));
      graph.keep(cycle, 'bad');
      for (let k = 0; k < cycle.length; k++) graph.keepEdge(cycle[k], k + 1 < cycle.length ? cycle[k + 1] : c, 'bad');
      calls.mark(top, 'bad');
      if (live()) {
        yield v.frame(
          48,
          `${c} is still visiting: it is on the current path ${[...cycle, c].join(' → ')}. The rules lead back to it, so these letters would each have to come before themselves: a cycle.`,
        );
      }
      calls.pop();
      return true;
    }
    if (state[code(c)] === DONE) {
      if (live()) {
        graph.pointer('letter', c).mark(c, 'done');
        if (from !== null) graph.markEdge(from, c, 'active');
        calls.mark(top, 'found');
        yield v.frame(
          51,
          from === null
            ? `${c} is already done: an earlier search placed it and everything after it.`
            : `${c} is already done, so it is already in finished. Reaching it again is not a cycle, which is why DONE needs its own colour.`,
        );
      }
      calls.pop();
      return false;
    }

    state[code(c)] = VISITING;
    path.push(c);
    graph.keep(c, 'compare').badge(c, 'visiting');
    const after = [...ALPHABET].filter((ch) => before[code(c)][code(ch)]);
    if (live()) {
      graph.pointer('letter', c).mark(c, 'active');
      if (from !== null) graph.markEdge(from, c, 'active');
      yield v.frame(
        53,
        after.length === 0
          ? `Mark ${c} as visiting. No rule puts any letter after ${c}, so there is nothing to follow.`
          : `Mark ${c} as visiting: it stays on the current path until ${listOf(after)}, which must come after it, ${after.length === 1 ? 'is' : 'are'} done.`,
      );
    }

    for (const next of after) {
      const found = yield* hasCycle(next, c);
      if (found) {
        calls.mark(top, 'bad');
        if (live()) {
          graph.pointer('letter', c);
          yield v.frame(56, `The search below ${c} found a cycle, so pass true up the call stack.`);
        }
        calls.pop();
        return true;
      }
      graph.keepEdge(c, next, 'done');
    }

    state[code(c)] = DONE;
    path.pop();
    done.push(c);
    finished.push(c);
    graph.keep(c, 'done').badge(c, `done #${done.length}`);
    if (live()) {
      graph.pointer('letter', c).mark(c, 'found');
      finished.mark(done.length - 1, 'found');
      calls.mark(top, 'found');
      const insight: boolean = !labelled && after.length > 0;
      if (insight) labelled = true;
      yield v.frame(
        60,
        after.length === 0
          ? `${c} is done: nothing has to come after it. Append it to finished: "${done.join('')}".`
          : `Everything that must come after ${c} is already in finished, so append ${c} behind them: "${done.join('')}".${insight ? ' finished lists the alphabet back to front.' : ''}`,
      );
    }
    calls.pop();
    return false;
  }

  for (const ch of letters) {
    const found = yield* hasCycle(ch, null);
    if (found) {
      graph.pointer('letter', null);
      yield v.frame(
        30,
        `${budget < 0 ? 'The animation skipped some steps, which repeat the same pattern. ' : ''}Letters on a cycle can't be put in any order, so no alphabet exists: return "".`,
      );
      return '';
    }
  }
  graph.pointer('letter', null);
  const answer = [...done].reverse().join('');
  yield v.frame(
    33,
    `${budget < 0 ? 'The animation skipped some steps, which repeat the same pattern. ' : ''}Every letter is done with no cycle. finished = "${done.join('')}" lists each letter after all the letters that must follow it, so reversing it gives an order that respects every rule: "${answer}".`,
  );
  return answer;
};

export default trace;
