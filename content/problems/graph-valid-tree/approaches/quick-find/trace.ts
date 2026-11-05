import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const listOf = (items: number[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ n: number; edges: number[][] }> = function* ({ n, edges }, v) {
  const graph = v.graph('graph  (badge = group label; faded edges are not processed yet)');
  const group = v.array('group  (label of node i)', Array.from({ length: n }, (_, i) => i));
  const vars = v.vars();
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  for (let i = 0; i < n; i++) graph.node(i);
  for (const [a, b] of edges) graph.edge(a, b).keepEdge(a, b, 'muted');

  const m = edges.length;
  if (m !== n - 1) {
    yield* show(3, `A tree on ${n} node${n === 1 ? '' : 's'} has exactly ${n - 1} edge${n - 1 === 1 ? '' : 's'}, but there ${m === 1 ? 'is' : 'are'} ${m}.`);
    yield v.frame(
      4,
      m < n - 1
        ? `Each edge merges at most two pieces into one. Starting from ${n} separate nodes, ${m} edge${m === 1 ? '' : 's'} leave${m === 1 ? 's' : ''} at least ${n - m} pieces, so the graph can't be connected: return false.`
        : `Once ${n - 1} edges have connected everything, every extra edge joins two nodes that are already connected and closes a cycle. Return false.`,
    );
    return false;
  }
  yield* show(3, `A tree on ${n} node${n === 1 ? '' : 's'} has exactly ${n - 1} edge${n - 1 === 1 ? '' : 's'}, and there ${m === 1 ? 'is' : 'are'} ${m}. With the right count, the only thing left that can go wrong is a cycle.`);

  const labels = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < n; i++) graph.badge(i, `g${i}`);
  let checks = 0;
  vars.set('label checks', 0);
  yield* show(
    8,
    'Every node starts in its own group, labelled with its own number. Two nodes are connected exactly when their labels match, so checking an edge takes two array reads.',
  );

  for (const [a, b] of edges) {
    const keep = labels[a];
    const gone = labels[b];
    graph.keepEdge(a, b, 'active').mark([a, b], 'active');
    group.mark([a, b], 'active');
    vars.set('keep', keep).set('gone', gone);
    if (keep === gone) {
      graph.keepEdge(a, b, 'bad').mark([a, b], 'bad');
      group.mark([a, b], 'bad');
      yield* show(13, `Edge ${a}–${b}: both ends have label ${keep}, so they were already connected by earlier edges. Adding ${a}–${b} closes a cycle.`);
      yield v.frame(14, `A tree has no cycles, so return false, after ${checks} label checks.`);
      return false;
    }
    yield* show(13, `Edge ${a}–${b}: label ${keep} ≠ label ${gone}, so the edge joins two separate groups. Every node labelled ${gone} must now be relabelled ${keep}.`);

    const moved: number[] = [];
    for (let i = 0; i < n; i++) {
      if (labels[i] === gone) {
        labels[i] = keep;
        moved.push(i);
        group.set(i, keep);
        graph.badge(i, `g${keep}`);
      }
    }
    checks += n;
    group.range(0, n - 1).mark(moved, 'found');
    graph.keepEdge(a, b, 'found').mark(moved, 'found');
    vars.set('label checks', checks).mark('label checks', 'active');
    yield* show(
      17,
      `There is no list of who is in group ${gone}, so read all ${n} labels to find out. Only ${listOf(moved)} ${moved.length === 1 ? 'changes' : 'change'} to ${keep}, but all ${n} had to be checked.`,
    );
    group.range(null);
  }

  vars.mark('label checks', 'active');
  yield v.frame(
    22,
    m === 0
      ? 'A single node with no edges is already a tree: return true.'
      : `All ${m} edges joined two different groups, so there is no cycle, and ${n - 1} edges without a cycle connect all ${n} nodes: return true. That took ${checks} label checks, ${n} per merge. On a path of 10⁵ nodes it is about 10¹⁰.`,
  );
  return true;
};

export default trace;
