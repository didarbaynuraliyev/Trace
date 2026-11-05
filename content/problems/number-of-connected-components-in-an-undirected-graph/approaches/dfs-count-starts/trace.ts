import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const listOf = (items: number[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ n: number; edges: number[][] }> = function* ({ n, edges }, v) {
  const graph = v.graph('graph  (badge = component number)');
  const lists = v.map('neighbors  (every edge is stored at both ends)');
  const calls = v.stack('call stack');
  const vars = v.vars();
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  for (let i = 0; i < n; i++) graph.node(i);
  for (const [a, b] of edges) graph.edge(a, b).keepEdge(a, b, 'muted');
  const neighbors: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) lists.set(i, []);
  yield* show(8, `Before searching, build an empty neighbour list for each of the ${n} node${n === 1 ? '' : 's'}.`);
  for (const [a, b] of edges) {
    neighbors[a].push(b);
    neighbors[b].push(a);
    lists.set(a, [...neighbors[a]]).set(b, [...neighbors[b]]).mark(a, 'active').mark(b, 'active');
    graph.markEdge(a, b, 'active').mark([a, b], 'active');
    yield* show(12, `Edge ${a}–${b}: store ${b} in ${a}'s list and ${a} in ${b}'s list.`);
  }

  const seen = new Array<boolean>(n).fill(false);
  let components = 0;
  vars.set('components', 0);

  function* explore(node: number, from: number | null): Generator<Frame, void, void> {
    seen[node] = true;
    calls.push(`explore(${node})`);
    graph.keep(node, 'done').badge(node, `c${components}`).mark(node, 'active').pointer('node', node);
    if (from !== null) graph.keepEdge(from, node, 'found');
    lists.mark(node, 'active');
    const list = neighbors[node];
    yield* show(
      26,
      list.length === 0
        ? `Mark ${node} seen. It has no neighbours, so component ${components} is just this node.`
        : `Mark ${node} seen as part of component ${components}, then follow its neighbours: ${listOf(list)}.`,
    );
    for (const next of list) {
      if (!seen[next]) {
        graph.markEdge(node, next, 'active');
        yield* explore(next, node);
        graph.pointer('node', node);
      } else {
        graph.mark(node, 'active').mark(next, 'compare').markEdge(node, next, 'active');
        yield* show(28, `${node}'s neighbour ${next} is already seen, so don't walk it again.`);
      }
    }
    calls.pop();
  }

  for (let node = 0; node < n; node++) {
    graph.pointer('node', node);
    if (seen[node]) {
      graph.mark(node, 'compare');
      yield* show(17, `${node} is already seen: an earlier search reached it, so it belongs to a component that was already counted.`);
      continue;
    }
    components++;
    vars.set('components', components).mark('components', 'active');
    yield* show(18, `${node} hasn't been seen, so no earlier search reached it: it starts component ${components}. Explore everything reachable from it.`);
    yield* explore(node, null);
  }

  graph.pointer('node', null);
  vars.mark('components', 'found');
  yield v.frame(
    22,
    `Every node has been seen, and each search started on a node no earlier search could reach: ${components} component${components === 1 ? '' : 's'}.`,
  );
  return components;
};

export default trace;
