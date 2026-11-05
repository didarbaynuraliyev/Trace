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

  for (let i = 0; i < n; i++) graph.node(i).badge(i, `g${i}`);
  for (const [a, b] of edges) graph.edge(a, b).keepEdge(a, b, 'muted');
  const labels = Array.from({ length: n }, (_, i) => i);
  let components = n;
  let checks = 0;
  vars.set('components', components).set('label checks', 0);
  yield* show(
    7,
    `Every node starts in its own group, labelled with its own number, so there are ${n} component${n === 1 ? '' : 's'}. Two nodes are connected exactly when their labels match.`,
  );

  for (const [a, b] of edges) {
    const keep = labels[a];
    const gone = labels[b];
    graph.keepEdge(a, b, 'active').mark([a, b], 'active');
    group.mark([a, b], 'active');
    vars.set('keep', keep).set('gone', gone);
    if (keep === gone) {
      graph.keepEdge(a, b, 'done').mark([a, b], 'compare');
      group.mark([a, b], 'compare');
      yield* show(12, `Edge ${a}–${b}: both ends have label ${keep}, so they are already in the same component. Skip it; the count stays ${components}.`);
      continue;
    }
    yield* show(11, `Edge ${a}–${b}: label ${keep} ≠ label ${gone}, so the edge joins two components. Every node labelled ${gone} must now be relabelled ${keep}.`);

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
      15,
      `There is no list of who is in group ${gone}, so read all ${n} labels to find out. Only ${listOf(moved)} ${moved.length === 1 ? 'changes' : 'change'} to ${keep}, but all ${n} had to be checked.`,
    );
    group.range(null);
    components--;
    vars.set('components', components).mark('components', 'active');
    yield* show(19, `Two components became one: ${components} left.`);
  }

  const distinct = [...new Set(labels)];
  vars.mark('components', 'found').mark('label checks', 'active');
  yield v.frame(
    21,
    `Every edge has been processed, and ${distinct.length <= 10 ? distinct.length === 1 ? `the only label left is ${distinct[0]}` : `the labels left are ${listOf(distinct)}` : `${distinct.length} different labels are left`}: ${components} component${components === 1 ? '' : 's'}. That took ${checks} label checks, ${n} per merge. On a path of 10⁵ nodes it is about 10¹⁰.`,
  );
  return components;
};

export default trace;
