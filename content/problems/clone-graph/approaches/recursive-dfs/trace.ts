import type { Frame, GraphHandle, MapHandle, SeqHandle, TraceFn, VarsHandle, Viz } from '@viz';

const copy = (value: number) => `${value}′`;

interface State {
  node: number[][];
  original: GraphHandle;
  clone: GraphHandle;
  copies: MapHandle;
  calls: SeqHandle;
  vars: VarsHandle;
  made: Set<number>;
  cloneNeighbors: number[][];
  depth: number;
  deepest: number;
  explainedHit: boolean;
}

function* cloneNode(value: number, from: number | null, s: State, v: Viz): Generator<Frame, number, void> {
  s.calls.push(`clone(${value})`);
  s.depth++;
  s.deepest = Math.max(s.deepest, s.depth);
  s.vars.set('call depth', s.depth).set('deepest', s.deepest).mark('call depth', 'active');
  if (s.made.has(value)) {
    s.copies.mark(value, 'compare');
    s.clone.mark(value, 'compare');
    if (from !== null) s.clone.mark(from, 'active');
    const first: boolean = !s.explainedHit;
    s.explainedHit = true;
    yield v.frame(
      11,
      first
        ? `clone(${value}): ${value} is already in the map, so return ${copy(value)} at once. Because ${copy(value)} was stored before its neighbours were visited, this check is what stops the walk from going round the cycle forever.`
        : `clone(${value}): already copied, return ${copy(value)}`,
    );
    s.calls.pop();
    s.depth--;
    s.vars.set('call depth', s.depth);
    return value;
  }

  s.made.add(value);
  s.copies.set(value, copy(value)).mark(value, 'found');
  s.clone.node(value, copy(value)).keep(value, null).mark(value, 'found');
  s.original.keep(value, 'found').pointer('current', value).mark(value, 'active');
  const list = s.node[value - 1];
  yield v.frame(
    14,
    `clone(${value}): no copy yet. Make ${copy(value)} and record ${value} → ${copy(value)} before touching any neighbour, then recurse into ${list.length > 0 ? list.join(', ') : 'nothing: it has no neighbours'}.`,
  );

  for (const neighbor of list) {
    s.original.markEdge(value, neighbor, 'compare').mark(neighbor, 'compare').mark(value, 'active');
    const target = yield* cloneNode(neighbor, value, s, v);
    s.cloneNeighbors[value - 1].push(target);
    s.clone.edge(value, target).markEdge(value, target, 'active').mark(value, 'active').mark(target, 'compare');
    s.original.pointer('current', value).mark(value, 'active').markEdge(value, neighbor, 'compare');
    s.vars.mark('call depth', 'active');
    yield v.frame(16, `Back in clone(${value}): clone(${neighbor}) returned ${copy(target)}, so append it to ${copy(value)}.neighbors`);
  }

  s.original.keep(value, 'done');
  s.calls.pop();
  s.depth--;
  s.vars.set('call depth', s.depth);
  yield v.frame(18, `Every neighbour of ${value} is linked: clone(${value}) returns ${copy(value)} and its call frame is freed`);
  return value;
}

const trace: TraceFn<{ node: number[][] }> = function* ({ node }, v) {
  const n = node.length;
  const original = v.graph('original graph');
  const clone = v.graph('clone  (each arrow is one entry in a copy’s neighbors list)', { directed: true });
  const copies = v.map('copies  (original → its copy)');
  const calls = v.stack('call stack');
  const vars = v.vars();

  if (n === 0) {
    yield v.frame(3, 'First check whether there is a graph at all');
    yield v.frame(4, 'The input node is null, so there is nothing to copy: return null');
    return [];
  }

  for (let i = 1; i <= n; i++) {
    original.node(i);
    clone.node(i, '').keep(i, 'muted');
  }
  node.forEach((neighbors, i) => neighbors.forEach((to) => original.edge(i + 1, to)));
  vars.set('call depth', 0).set('deepest', 0);
  yield v.frame(6, 'Same map as the BFS, but the walk is a recursive call per neighbour instead of a queue');

  const state: State = {
    node,
    original,
    clone,
    copies,
    calls,
    vars,
    made: new Set<number>(),
    cloneNeighbors: Array.from({ length: n }, () => []),
    depth: 0,
    deepest: 0,
    explainedHit: false,
  };
  yield* cloneNode(1, null, state, v);

  original.pointer('current', null);
  clone.keep(1, 'found');
  vars.mark('deepest', 'active');
  yield v.frame(
    6,
    `clone(1) returns ${copy(1)} and the copy is complete. Same work as the BFS, but the call stack went ${state.deepest} deep for ${n} node${n === 1 ? '' : 's'}: on a long path it nests one call per node, where the BFS queue holds waiting nodes on the heap.`,
  );
  return state.cloneNeighbors;
};

export default trace;
