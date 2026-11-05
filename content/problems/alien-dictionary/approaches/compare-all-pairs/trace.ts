import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);
const code = (ch: string) => ch.charCodeAt(0) - 97;

function neighbourRules(words: string[]): boolean[][] {
  const rules = Array.from({ length: 26 }, () => new Array<boolean>(26).fill(false));
  for (let i = 0; i + 1 < words.length; i++) {
    const a = words[i];
    const b = words[i + 1];
    let j = 0;
    while (j < a.length && j < b.length && a[j] === b[j]) j++;
    if (j < a.length && j < b.length) rules[code(a[j])][code(b[j])] = true;
  }
  return rules;
}

function chainOf(rules: boolean[][], from: number, to: number): string[] | null {
  const previous = new Map<number, number>([[from, from]]);
  const queue = [from];
  while (queue.length > 0) {
    const x = queue.shift()!;
    if (x === to) break;
    for (let y = 0; y < 26; y++) {
      if (rules[x][y] && !previous.has(y)) {
        previous.set(y, x);
        queue.push(y);
      }
    }
  }
  if (!previous.has(to)) return null;
  const path = [to];
  while (path[path.length - 1] !== from) path.push(previous.get(path[path.length - 1])!);
  return path.reverse().map((c) => ALPHABET[c]);
}

const trace: TraceFn<{ words: string[] }> = function* ({ words }, v) {
  const list = v.array('words', words);
  const upper = v.array('words[i]', [], { style: 'chars' });
  const lower = v.array('words[k]', [], { style: 'chars' });
  const vars = v.vars();
  const graph = v.graph('rules  (x → y: x comes before y, badge = in-degree)', { directed: true });
  const ready = v.queue('ready  (nothing left that must come first)');
  const order = v.array('order', [], { style: 'chars' });
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  const used = new Set(words.join(''));
  const letters = [...ALPHABET].filter((ch) => used.has(ch));
  const before = Array.from({ length: 26 }, () => new Array<boolean>(26).fill(false));
  const indegree = new Array<number>(26).fill(0);
  const fromNeighbours = neighbourRules(words);
  const pairs = (words.length * (words.length - 1)) / 2;
  let compared = 0;
  let letterChecks = 0;
  let redundant = 0;
  let explainedRedundant = false;

  for (const ch of letters) graph.node(ch).badge(ch, 'in 0');
  vars.set('pairs compared', 0).set('letter comparisons', 0).set('rules already implied', 0);
  yield v.frame(
    5,
    `${words.length} words give ${pairs} pair${pairs === 1 ? '' : 's'}. To be safe, this version compares every word with every later word, not just with the next one.`,
  );

  for (let i = 0; i < words.length; i++) {
    for (let k = i + 1; k < words.length; k++) {
      const a = words[i];
      const b = words[k];
      let j = 0;
      while (j < a.length && j < b.length && a[j] === b[j]) j++;
      compared++;
      letterChecks += Math.min(j + 1, a.length, b.length);
      vars.set('pairs compared', compared).set('letter comparisons', letterChecks);
      const neighbours = k === i + 1;
      const which = neighbours ? 'Neighbours' : `Not neighbours (${k - i} apart)`;
      const showPair = () => {
        list.pointer('i', i).pointer('k', k).mark(i, 'active').mark(k, 'compare');
        upper.setAll(a.split('')).range(j > 0 ? 0 : null, j - 1).pointer('j', j < a.length ? j : null);
        lower.setAll(b.split('')).range(j > 0 ? 0 : null, j - 1).pointer('j', j < b.length ? j : null);
        vars.mark('pairs compared', 'active');
      };
      const shared = j > 0 ? ` They agree on "${a.slice(0, j)}".` : '';

      if (j === a.length || j === b.length) {
        if (a.length > b.length) {
          showPair();
          upper.mark(span(j, a.length), 'bad');
          list.mark(i, 'bad').mark(k, 'bad');
          yield v.frame(
            15,
            `${budget < 0 ? 'The animation skipped some pairs. ' : ''}"${b}" is the start of "${a}" but is listed after it. In every alphabet a word comes before its longer extensions, so no order fits: return "".`,
          );
          return '';
        }
        if (live()) {
          showPair();
          yield v.frame(13, `${which}.${shared} "${a}" simply ends first, which is fine in any alphabet: no rule.`);
        }
        continue;
      }

      const x = a[j];
      const y = b[j];
      const known = before[code(x)][code(y)];
      const via = neighbours || known ? null : chainOf(fromNeighbours, code(x), code(y));
      if (via) {
        redundant++;
        vars.set('rules already implied', redundant);
      }
      if (!known) {
        before[code(x)][code(y)] = true;
        indegree[code(y)]++;
        graph.edge(x, y).badge(y, `in ${indegree[code(y)]}`);
      }
      if (!live()) continue;
      showPair();
      upper.mark(j, 'active').mark(span(j + 1, a.length), 'muted');
      lower.mark(j, 'compare').mark(span(j + 1, b.length), 'muted');
      graph.markEdge(x, y, 'active');
      if (known) {
        yield v.frame(20, `${which}.${shared} The first difference is ${x} vs ${y}, and the rule ${x} → ${y} is already in the table.`);
        continue;
      }
      graph.mark(x, 'active').mark(y, 'compare');
      let note = `${which}.${shared} The first difference is ${x} vs ${y}, so ${x} comes before ${y}.`;
      if (via) {
        vars.mark('rules already implied', 'bad');
        note += ` Neighbour pairs alone already force ${via.join(' → ')}, so this rule tells an alphabet nothing new.`;
        if (!explainedRedundant) {
          explainedRedundant = true;
          note += ' If the list is sorted at all, its order chains from neighbour to neighbour, so pairs further apart can only repeat what neighbours say.';
        }
      } else if (!neighbours) {
        note += ' Neighbour pairs alone don\'t force this one, which only happens when the words contradict each other.';
      }
      yield v.frame(21, note);
    }
  }
  list.pointer('i', null).pointer('k', null);
  upper.pointer('j', null).range(null);
  lower.pointer('j', null).range(null);

  for (const ch of letters) {
    if (indegree[code(ch)] === 0) {
      ready.push(ch);
      graph.keep(ch, 'compare');
    }
  }
  vars.mark('pairs compared', 'active').mark('letter comparisons', 'active');
  const neighbourPairs = Math.max(0, words.length - 1);
  if (live()) {
    yield v.frame(
      47,
      `${compared} pairs compared where the ${neighbourPairs} neighbour pair${neighbourPairs === 1 ? '' : 's'} would do. ${
        ready.length > 0
          ? `Letters with in-degree 0 can go first; queue them alphabetically: ${ready.values.join(', ')}.`
          : 'Every letter has some letter that must come before it: there is no place to start.'
      }`,
    );
  }

  const placed: string[] = [];
  while (ready.length > 0) {
    const ch = ready.shift() as string;
    placed.push(ch);
    order.push(ch);
    graph.keep(ch, 'done').pointer('letter', ch);
    if (live()) {
      order.mark(placed.length - 1, 'found');
      graph.mark(ch, 'active');
      yield v.frame(54, `Take ${ch}: every letter that must come before it is already placed. order = "${placed.join('')}"`);
    }
    for (let next = 0; next < 26; next++) {
      if (!before[code(ch)][next]) continue;
      const nx = ALPHABET[next];
      indegree[next]--;
      graph.badge(nx, `in ${indegree[next]}`).keepEdge(ch, nx, 'done');
      if (indegree[next] === 0) {
        ready.push(nx);
        graph.keep(nx, 'compare');
      }
      if (!live()) continue;
      graph.markEdge(ch, nx, 'found').mark(nx, 'compare');
      yield indegree[next] === 0
        ? v.frame(57, `${nx} no longer waits on any letter, so it joins the queue`)
        : v.frame(56, `${nx} still waits on ${indegree[next]} more letter${indegree[next] === 1 ? '' : 's'}`);
    }
  }
  graph.pointer('letter', null);

  const skipped = budget < 0 ? 'The animation skipped some steps, which repeat the same pattern. ' : '';
  const cost = `${compared} pair comparisons and ${letterChecks} letter comparisons; neighbours alone would have needed ${neighbourPairs} pairs.`;
  if (placed.length === letters.length) {
    yield v.frame(61, `${skipped}All ${letters.length} letters are placed and every rule is respected: "${placed.join('')}". That took ${cost}`);
    return placed.join('');
  }
  const stuck = letters.filter((ch) => indegree[code(ch)] > 0);
  graph.keep(stuck, 'bad');
  yield v.frame(
    61,
    `${skipped}Only ${placed.length} of ${letters.length} letters could be placed. ${stuck.join(', ')} wait on each other in a cycle, so no alphabet exists: return "". That took ${cost}`,
  );
  return '';
};

export default trace;
