import type { Frame, TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const chain = (nodes: number[]) => (nodes.length <= 10 ? nodes.join('–') : `${nodes.slice(0, 4).join('–')}–…–${nodes.slice(-3).join('–')}`);
const listOf = (items: number[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ edges: number[][] }> = function* ({ edges }, v) {
  const n = edges.length;
  const graph = v.graph('graph  (faded edges are not added yet)');
  const calls = v.stack('call stack  (the current search path)');
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  for (let i = 1; i <= n; i++) graph.node(i);
  for (const [a, b] of edges) graph.edge(a, b).keepEdge(a, b, 'muted');
  const neighbors: number[][] = Array.from({ length: n + 1 }, () => []);
  let searches = 0;
  let visits = 0;
  let repeats = 0;
  vars.set('searches', 0).set('nodes visited', 0).set('visited again', 0);
  yield v.frame(
    6,
    `${n} nodes, each with an empty neighbour list. Edges go in one at a time, and before each one a search checks whether its ends are already connected.`,
  );

  const searchedBefore = new Set<number>();
  const path: number[] = [];
  let foundPath: number[] = [];
  let explainedRepeat = false;

  function* connected(from: number, to: number, seen: Set<number>, via: number | null, walked: number[]): Generator<Frame, boolean, void> {
    calls.push(`connected(${from})`);
    path.push(from);
    if (from === to) {
      foundPath = [...path];
      if (live()) {
        graph.mark(to, 'found');
        if (via !== null) graph.markEdge(via, from, 'found');
        calls.mark(calls.length - 1, 'found');
        yield v.frame(20, `Reached ${to}. The path ${chain(path)} already joins the two ends, so the answer is true.`);
      }
      calls.pop();
      path.pop();
      return true;
    }
    seen.add(from);
    walked.push(from);
    visits++;
    const again = searchedBefore.has(from);
    if (again) repeats++;
    graph.keep(from, again ? 'bad' : 'done');
    vars.set('nodes visited', visits).set('visited again', repeats);
    if (live()) {
      graph.mark(from, 'active').pointer('node', from);
      if (via !== null) graph.markEdge(via, from, 'active');
      vars.mark('nodes visited', 'active');
      if (again) vars.mark('visited again', 'bad');
      const list = neighbors[from];
      const unseen = list.filter((x) => !seen.has(x));
      let note = `Visit ${from} and add it to seen. `;
      if (list.length === 0) note += 'It has no edges yet, so this branch ends here.';
      else if (unseen.length === 0) note += `Its neighbours (${listOf(list)}) are already seen, so this branch ends here.`;
      else note += `Go on to its unseen neighbour${unseen.length === 1 ? '' : 's'}: ${listOf(unseen)}.`;
      if (again && !explainedRepeat) {
        explainedRepeat = true;
        note += ` It turns red: an earlier search already walked through ${from}, and this one walks it again.`;
      }
      yield v.frame(22, note);
    }
    for (const next of neighbors[from]) {
      if (seen.has(next)) continue;
      const found = yield* connected(next, to, seen, from, walked);
      if (found) {
        calls.pop();
        path.pop();
        return true;
      }
    }
    calls.pop();
    path.pop();
    return false;
  }

  for (const [a, b] of edges) {
    searches++;
    vars.set('searches', searches);
    graph.keepEdge(a, b, 'active').pointer('node', null);
    if (live()) {
      graph.mark([a, b], 'compare');
      vars.mark('searches', 'active');
      yield v.frame(
        9,
        searches === 1
          ? `Edge ${a}–${b}. Is there already a path from ${a} to ${b}? Search from ${a} with an empty seen set.`
          : `Edge ${a}–${b}. Start a brand-new search from ${a} with an empty seen set: nothing the earlier searches learned carries over.`,
      );
    }
    const seen = new Set<number>();
    const walked: number[] = [];
    const found = yield* connected(a, b, seen, null, walked);
    graph.pointer('node', null);
    for (const node of walked) graph.keep(node, null);

    if (found) {
      const loop = foundPath;
      for (let i = 0; i + 1 < loop.length; i++) graph.keepEdge(loop[i], loop[i + 1], 'compare');
      graph.keepEdge(a, b, 'bad').keep(loop, 'bad');
      vars.mark('nodes visited', 'active').mark('visited again', 'bad');
      yield v.frame(
        10,
        `${budget < 0 ? 'The animation skipped some searches, which repeat the same pattern. ' : ''}${a} and ${b} were already connected, so ${a}–${b} closes the cycle ${chain([...loop, a])}${loop.length > 9 ? ` through ${loop.length} nodes` : ''}. Every other cycle edge came earlier in the list: return [${a}, ${b}]. That took ${searches} search${searches === 1 ? '' : 'es'} and ${plural(visits, 'node visit')}, ${repeats} of them repeats. On a chain of 10⁵ nodes whose extra edge comes last, each search re-walks the whole chain: about 5·10⁹ visits.`,
      );
      return [a, b];
    }

    neighbors[a].push(b);
    neighbors[b].push(a);
    for (const node of walked) searchedBefore.add(node);
    graph.keepEdge(a, b, null);
    if (live()) {
      graph.markEdge(a, b, 'found').mark([a, b], 'found');
      yield v.frame(
        12,
        `The search visited ${plural(walked.length, 'node')} and never met ${b}, so ${a} and ${b} sit in separate pieces. Adding ${a}–${b} can't close a cycle: store it in both lists.`,
      );
    }
  }

  yield v.frame(15, 'Every edge joined two separate pieces, so there was no cycle to remove.');
  return [];
};

export default trace;
