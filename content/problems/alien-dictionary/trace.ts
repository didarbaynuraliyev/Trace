import type { Frame, TraceFn, Viz } from '@viz';

interface Input {
  words: string[];
}

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
const span = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);

function* run({ words }: Input, v: Viz): Generator<Frame, string, void> {
  const list = v.array('words', words);
  const upper = v.array('words[i]', [], { style: 'chars' });
  const lower = v.array('words[i + 1]', [], { style: 'chars' });
  const graph = v.graph('rules  (x → y: x comes before y, badge = in-degree)', { directed: true });
  const ready = v.queue('ready  (nothing left that must come first)');
  const order = v.array('order', [], { style: 'chars' });
  const used = new Set(words.join(''));
  const letters = [...ALPHABET].filter((ch) => used.has(ch));
  const before = Array.from({ length: 26 }, () => new Array<boolean>(26).fill(false));
  const indegree = new Array<number>(26).fill(0);
  const code = (ch: string) => ch.charCodeAt(0) - 97;
  let labelled = false;

  for (const ch of letters) graph.node(ch).badge(ch, 'in 0');
  yield v.frame(
    3,
    `The words use ${letters.length} letter${letters.length === 1 ? '' : 's'}: ${letters.join(', ')}. Only neighbouring words need comparing, and each pair can reveal at most one rule.`,
  );

  for (let i = 0; i + 1 < words.length; i++) {
    const a = words[i];
    const b = words[i + 1];
    let j = 0;
    while (j < a.length && j < b.length && a[j] === b[j]) j++;
    list.pointer('i', i).mark(i, 'active').mark(i + 1, 'compare');
    upper.setAll(a.split('')).range(j > 0 ? 0 : null, j - 1).pointer('j', j < a.length ? j : null);
    lower.setAll(b.split('')).range(j > 0 ? 0 : null, j - 1).pointer('j', j < b.length ? j : null);
    const shared = j > 0 ? `The words agree on "${a.slice(0, j)}". ` : '';
    if (j === a.length || j === b.length) {
      if (a.length > b.length) {
        upper.mark(span(j, a.length), 'bad');
        list.mark(i, 'bad').mark(i + 1, 'bad');
        yield v.frame(
          14,
          `"${b}" is the start of "${a}" but is listed after it. In every alphabet a word comes before its longer extensions, so no order fits: return "".`,
        );
        return '';
      }
      yield v.frame(
        12,
        a === b ? `"${a}" appears twice in a row: that reveals nothing` : `${shared}"${a}" simply ends first, which is fine in any alphabet: no rule`,
      );
      continue;
    }
    const x = a[j];
    const y = b[j];
    upper.mark(j, 'active').mark(span(j + 1, a.length), 'muted');
    lower.mark(j, 'compare').mark(span(j + 1, b.length), 'muted');
    if (before[code(x)][code(y)]) {
      graph.markEdge(x, y, 'active');
      yield v.frame(19, `${shared}The first difference is ${x} vs ${y}, and the rule ${x} → ${y} is already known`);
      continue;
    }
    before[code(x)][code(y)] = true;
    indegree[code(y)]++;
    graph.edge(x, y).markEdge(x, y, 'active').mark(x, 'active').mark(y, 'compare').badge(y, `in ${indegree[code(y)]}`);
    const rest = j + 1 < a.length || j + 1 < b.length;
    const insight: boolean = !labelled && rest;
    labelled ||= insight;
    yield v.frame(
      21,
      `${shared}The first difference is ${x} vs ${y}, so ${x} comes before ${y}.${insight ? ' The letters after it tell nothing: the two words are already ordered by this position.' : ''}`,
      insight ? 'insight' : undefined,
    );
  }
  list.pointer('i', null);
  upper.pointer('j', null).range(null);
  lower.pointer('j', null).range(null);

  for (const ch of letters) {
    if (indegree[code(ch)] === 0) {
      ready.push(ch);
      graph.keep(ch, 'compare');
    }
  }
  yield v.frame(
    45,
    ready.length > 0
      ? `Every rule is in the graph. Letters with in-degree 0 can go first; queue them alphabetically: ${ready.values.join(', ')}`
      : `Every rule is in the graph, but every letter has some letter that must come before it: there is no place to start`,
  );

  const placed: string[] = [];
  while (ready.length > 0) {
    const ch = ready.shift() as string;
    placed.push(ch);
    order.push(ch);
    order.mark(placed.length - 1, 'found');
    graph.keep(ch, 'done').mark(ch, 'active').pointer('letter', ch);
    yield v.frame(52, `Take ${ch}: every letter that must come before it is already placed. order = "${placed.join('')}"`);
    for (let next = 0; next < 26; next++) {
      if (!before[code(ch)][next]) continue;
      const nx = ALPHABET[next];
      indegree[next]--;
      graph.badge(nx, `in ${indegree[next]}`).markEdge(ch, nx, 'found').keepEdge(ch, nx, 'done').mark(nx, 'compare');
      if (indegree[next] === 0) {
        ready.push(nx);
        graph.keep(nx, 'compare');
        yield v.frame(55, `${nx} no longer waits on any letter, so it joins the queue`);
      } else {
        yield v.frame(54, `${nx} still waits on ${indegree[next]} more letter${indegree[next] === 1 ? '' : 's'}`);
      }
    }
  }
  graph.pointer('letter', null);

  if (placed.length === letters.length) {
    yield v.frame(59, `All ${letters.length} letters are placed and every rule is respected: "${placed.join('')}"`);
    return placed.join('');
  }
  const stuck = letters.filter((ch) => indegree[code(ch)] > 0);
  graph.keep(stuck, 'bad');
  yield v.frame(
    59,
    `Only ${placed.length} of ${letters.length} letters could be placed. ${stuck.join(', ')} wait on each other in a cycle, so no alphabet exists: return "".`,
  );
  return '';
}

const trace: TraceFn<Input> = (input, v) => capped(run(input, v));

export default trace;
