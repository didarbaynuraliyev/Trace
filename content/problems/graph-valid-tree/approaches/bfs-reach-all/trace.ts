import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const listOf = (items: number[]) => (items.length === 1 ? String(items[0]) : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

const trace: TraceFn<{ n: number; edges: number[][] }> = function* ({ n, edges }, v) {
  const graph = v.graph('graph  (faded edges are not used yet)');
  const lists = v.map('neighbors  (every edge is stored at both ends)');
  const queue = v.queue('queue');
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
  yield* show(
    3,
    `A tree on ${n} node${n === 1 ? '' : 's'} has exactly ${n - 1} edge${n - 1 === 1 ? '' : 's'}, and there ${m === 1 ? 'is' : 'are'} ${m}. With exactly ${n - 1} edges, the graph is a tree if and only if it is connected, so one search from node 0 decides it.`,
  );

  const neighbors: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) lists.set(i, []);
  yield* show(8, `Before searching, build an empty neighbour list for each of the ${n} nodes.`);
  for (const [a, b] of edges) {
    neighbors[a].push(b);
    neighbors[b].push(a);
    lists.set(a, [...neighbors[a]]).set(b, [...neighbors[b]]).mark(a, 'active').mark(b, 'active');
    graph.markEdge(a, b, 'active').mark([a, b], 'active');
    yield* show(12, `Edge ${a}–${b}: store ${b} in ${a}'s list and ${a} in ${b}'s list.`);
  }

  const seen = new Array<boolean>(n).fill(false);
  const via = new Array<number>(n).fill(-1);
  seen[0] = true;
  queue.push(0);
  let reached = 1;
  graph.keep(0, 'compare').badge(0, 'start');
  vars.set('reached', reached);
  yield* show(18, 'Start the search at node 0: mark it seen and queue it. reached counts every node the search has found.');

  while (queue.length > 0) {
    const node = queue.shift() as number;
    graph.keep(node, 'done').mark(node, 'active').pointer('node', node);
    lists.mark(node, 'active');
    const list = neighbors[node];
    yield* show(
      20,
      list.length === 0 ? `Take ${node} from the queue. It has no neighbours.` : `Take ${node} from the queue and look at its neighbours: ${listOf(list)}.`,
    );
    for (const next of list) {
      graph.markEdge(node, next, 'active').mark(next, 'compare');
      if (!seen[next]) {
        seen[next] = true;
        via[next] = node;
        queue.push(next);
        reached++;
        graph.keep(next, 'compare').keepEdge(node, next, 'found');
        vars.set('reached', reached).mark('reached', 'active');
        yield* show(25, `${next} is new: mark it seen and queue it. ${reached} of ${n} nodes reached.`);
      } else if (via[node] === next) {
        yield* show(22, `${next} is already seen: it is the node ${node} was reached from, so this is the same edge seen from the other end.`);
      } else {
        graph.markEdge(node, next, 'bad');
        yield* show(22, `${next} is already seen, but ${node} wasn't reached from it: ${next} can be reached two ways, so there is a cycle.`);
      }
    }
  }

  graph.pointer('node', null);
  const ok = reached === n;
  const missed: number[] = [];
  for (let i = 0; i < n; i++) if (!seen[i]) missed.push(i);
  graph.keep(missed, 'bad');
  vars.mark('reached', ok ? 'found' : 'bad');
  yield v.frame(
    29,
    ok
      ? `The search reached all ${n} nodes, so the graph is connected. Connected with ${n - 1} edges means a tree: return true.`
      : `The search reached only ${reached} of ${n} nodes: ${listOf(missed)} ${missed.length === 1 ? 'is' : 'are'} cut off. With only ${n - 1} edges, some edge must have been spent on a cycle. Return false.`,
  );
  return ok;
};

export default trace;
