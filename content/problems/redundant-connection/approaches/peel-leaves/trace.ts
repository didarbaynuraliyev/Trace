import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const listOf = (items: number[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ edges: number[][] }> = function* ({ edges }, v) {
  const n = edges.length;
  const graph = v.graph('graph  (badge = degree: edges still attached)');
  const list = v.array('edges', edges.map(([a, b]) => `${a}–${b}`));
  const leaves = v.queue('leaves  (degree 1: hanging by one edge)');
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;

  for (let i = 1; i <= n; i++) graph.node(i).badge(i, 'deg 0');
  const neighbors: number[][] = Array.from({ length: n + 1 }, () => []);
  const degree = new Array<number>(n + 1).fill(0);
  yield v.frame(
    8,
    `${n} nodes and ${n} edges: one edge more than a tree, so exactly one cycle. Plan: peel away everything that is not on it, then pick the last edge between two survivors.`,
  );

  for (let i = 0; i < n; i++) {
    const [a, b] = edges[i];
    neighbors[a].push(b);
    neighbors[b].push(a);
    degree[a]++;
    degree[b]++;
    graph.edge(a, b).badge(a, `deg ${degree[a]}`).badge(b, `deg ${degree[b]}`);
    if (live()) {
      graph.markEdge(a, b, 'active').mark([a, b], 'active');
      list.mark(i, 'active');
      yield v.frame(13, `Edge ${a}–${b}: store it in both lists and count it at both ends. degree[${a}] = ${degree[a]}, degree[${b}] = ${degree[b]}.`);
    }
  }

  const first: number[] = [];
  for (let node = 1; node <= n; node++) {
    if (degree[node] === 1) {
      first.push(node);
      leaves.push(node);
    }
  }
  if (live()) {
    graph.mark(first, 'compare');
    yield v.frame(
      18,
      first.length === 0
        ? 'Every node has degree 2 or more, so nothing hangs loose: the whole graph is the cycle.'
        : `${listOf(first)} ${first.length === 1 ? 'has' : 'have'} degree 1. A cycle enters and leaves each of its nodes, so a node with a single edge can't be on it: queue ${first.length === 1 ? 'it' : 'them'} for peeling.`,
    );
  }

  const queue = [...first];
  while (queue.length > 0) {
    const leaf = queue.shift()!;
    leaves.shift();
    degree[leaf] = 0;
    graph.keep(leaf, 'muted').badge(leaf, 'peeled');
    const freed: number[] = [];
    const still: number[] = [];
    let parent = -1;
    for (const next of neighbors[leaf]) {
      if (degree[next] > 0) {
        parent = next;
        degree[next]--;
        graph.keepEdge(leaf, next, 'muted').badge(next, `deg ${degree[next]}`);
        if (degree[next] === 1) {
          queue.push(next);
          leaves.push(next);
          freed.push(next);
        } else {
          still.push(next);
        }
      }
    }
    if (!live()) continue;
    graph.mark(leaf, 'active');
    if (parent > 0) graph.mark(parent, freed.length > 0 ? 'compare' : 'active');
    let note = `Peel ${leaf}: set its degree to 0.`;
    if (freed.length > 0) note += ` Its last neighbour ${freed[0]} drops to degree 1, so ${freed[0]} now hangs by one edge as well: queue it.`;
    else if (still.length > 0) note += ` Its last neighbour ${still[0]} drops to degree ${degree[still[0]]}, still held by ${degree[still[0]]} edges, so it stays.`;
    yield v.frame(freed.length > 0 ? 26 : 25, note);
  }

  const cycle: number[] = [];
  for (let node = 1; node <= n; node++) if (degree[node] > 0) cycle.push(node);
  graph.keep(cycle, 'found');
  if (live()) {
    yield v.frame(
      21,
      `No leaves left. Every node still standing (${cycle.length <= 10 ? listOf(cycle) : `${cycle.length} nodes`}) has degree 2 or more, and with one cycle in the graph they are exactly the cycle. Now scan the edges from the back.`,
    );
  }

  for (let i = n - 1; i >= 0; i--) {
    const [a, b] = edges[i];
    list.pointer('i', i);
    if (degree[a] > 0 && degree[b] > 0) {
      list.keep(i, 'found');
      graph.keepEdge(a, b, 'bad').mark([a, b], 'active');
      for (let k = 0; k < n; k++) {
        const [x, y] = edges[k];
        if (k !== i && degree[x] > 0 && degree[y] > 0) graph.keepEdge(x, y, 'compare');
      }
      yield v.frame(
        32,
        `${budget < 0 ? 'The animation skipped some steps, which repeat the same pattern. ' : ''}${a} and ${b} both survived the peeling, so ${a}–${b} is on the cycle, and scanning from the back makes it the last cycle edge in the list: return [${a}, ${b}].`,
      );
      return [a, b];
    }
    const gone = degree[a] === 0 ? a : b;
    list.keep(i, 'muted');
    if (live()) {
      list.mark(i, 'active');
      graph.markEdge(a, b, 'active').mark(gone, 'bad');
      yield v.frame(31, `${a}–${b}: ${gone} was peeled, so this edge is not on the cycle, and removing it would split the graph. Keep scanning.`);
    }
  }

  yield v.frame(35, 'No edge has both ends on a cycle, so there is nothing to remove.');
  return [];
};

export default trace;
