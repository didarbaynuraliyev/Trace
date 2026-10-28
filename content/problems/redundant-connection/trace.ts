import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const listOf = (nodes: number[]) => (nodes.length === 1 ? String(nodes[0]) : `${nodes.slice(0, -1).join(', ')} and ${nodes[nodes.length - 1]}`);

function pathBetween(adjacent: number[][], from: number, to: number): number[] {
  const previous = new Map<number, number>([[from, from]]);
  const queue = [from];
  while (queue.length > 0) {
    const x = queue.shift()!;
    if (x === to) break;
    for (const y of adjacent[x]) {
      if (!previous.has(y)) {
        previous.set(y, x);
        queue.push(y);
      }
    }
  }
  const path = [to];
  while (path[path.length - 1] !== from) path.push(previous.get(path[path.length - 1])!);
  return path.reverse();
}

const trace: TraceFn<{ edges: number[][] }> = function* ({ edges }, v) {
  const n = edges.length;
  const input = v.graph('graph  (faded edges are not processed yet)');
  const forest = v.graph('parent pointers  (x → parent[x]; no arrow out = a root)', { directed: true });
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  for (let i = 1; i <= n; i++) {
    input.node(i);
    forest.node(i).badge(i, 'rank 0');
  }
  for (const [a, b] of edges) input.edge(a, b).keepEdge(a, b, 'muted');
  const parent = Array.from({ length: n + 1 }, (_, i) => i);
  const rank = new Array<number>(n + 1).fill(0);
  const adjacent: number[][] = Array.from({ length: n + 1 }, () => []);
  yield* show(
    10,
    `${n} edges on ${n} nodes: one more than a tree needs, so exactly one cycle hides in here. Every node starts as the root of its own group (no arrow out).`,
  );

  function* find(x: number, line: number, name: string): Generator<Frame, number, void> {
    const path = [x];
    while (parent[path[path.length - 1]] !== path[path.length - 1]) path.push(parent[path[path.length - 1]]);
    const root = path[path.length - 1];
    forest.mark(path, 'compare').mark(root, 'found').pointer(name, root);
    for (let i = 0; i + 1 < path.length; i++) forest.markEdge(path[i], path[i + 1], 'active');
    yield* show(
      line,
      path.length === 1
        ? `${x} has no arrow out, so ${x} is the root of its own group`
        : `Follow the arrows from ${x}: ${path.join(' → ')}. ${root} has no arrow out, so it is the root of ${x}'s group.`,
    );
    const moved = path.slice(0, -2);
    if (moved.length > 0) {
      for (const node of moved) {
        forest.removeEdge(node, parent[node]);
        parent[node] = root;
        forest.edge(node, root).markEdge(node, root, 'found');
      }
      forest.mark(moved, 'active').mark(root, 'found');
      yield* show(
        22,
        `Path compression: on the way back, ${listOf(moved)} ${moved.length === 1 ? 'is' : 'are'} pointed straight at root ${root}, so the next find from there takes one hop`,
      );
    }
    return root;
  }

  for (const [a, b] of edges) {
    input.keepEdge(a, b, 'active').keep([a, b], 'active');
    forest.pointer('rootA', null).pointer('rootB', null).mark([a, b], 'active');
    const separate = parent[a] === a && parent[b] === b;
    let rootA = a;
    let rootB = b;
    if (separate) {
      forest.mark([a, b], 'found').pointer('rootA', a).pointer('rootB', b);
      yield* show(29, `Edge ${a}–${b}. Neither end has an arrow out, so each is the root of its own group and the edge joins two separate groups.`);
    } else {
      yield* show(13, `Edge ${a}–${b}. If ${a} and ${b} are already connected, this edge is the one that closes the cycle. Find the root of each end.`);
      rootA = yield* find(a, 28, 'rootA');
      rootB = yield* find(b, 29, 'rootB');
    }

    if (rootA === rootB) {
      input.keepEdge(a, b, 'bad');
      forest.mark(rootA, 'bad');
      yield* show(
        31,
        `Both ends lead to root ${rootA}: earlier edges already connect ${a} and ${b}, so ${a}–${b} closes a cycle. It is the first edge that fails to merge anything.`,
        'insight',
      );
      const loop = pathBetween(adjacent, a, b);
      for (let i = 0; i + 1 < loop.length; i++) input.keepEdge(loop[i], loop[i + 1], 'compare');
      input.keep([a, b], null).keep(loop, 'bad');
      forest.pointer('rootA', null).pointer('rootB', null);
      yield v.frame(
        14,
        `The cycle is ${[...loop, a].join('–')}. Removing any of its edges leaves a tree, but all the others were merges that came earlier in the list. So ${a}–${b} is the last cycle edge: return [${a}, ${b}].`,
      );
      return [a, b];
    }

    const lead = separate ? '' : 'Different roots, so the groups are separate. ';
    let child: number;
    let top: number;
    let line: number;
    let note: string;
    if (rank[rootA] < rank[rootB]) {
      parent[rootA] = rootB;
      [child, top, line] = [rootA, rootB, 34];
      note = `${lead}${rootA}'s tree has the lower rank (${rank[rootA]} < ${rank[rootB]}), so it goes under ${rootB} and the merged tree gets no taller.`;
    } else if (rank[rootA] > rank[rootB]) {
      parent[rootB] = rootA;
      [child, top, line] = [rootB, rootA, 36];
      note = `${lead}${rootB}'s tree has the lower rank (${rank[rootB]} < ${rank[rootA]}), so it goes under ${rootA} and the merged tree gets no taller.`;
    } else {
      parent[rootB] = rootA;
      rank[rootA]++;
      [child, top, line] = [rootB, rootA, 38];
      note = `${lead}Equal ranks (${rank[rootA] - 1}), so ${rootB} goes under ${rootA} and ${rootA}'s rank grows to ${rank[rootA]}.`;
    }
    adjacent[a].push(b);
    adjacent[b].push(a);
    forest.edge(child, top).markEdge(child, top, 'found').badge(child, null).badge(top, `rank ${rank[top]}`).mark(child, 'active').mark(top, 'found');
    input.keepEdge(a, b, 'found');
    yield* show(line, note);
    input.keep([a, b], null);
  }

  yield v.frame(17, 'Every edge merged two groups, so there was no cycle to remove');
  return [];
};

export default trace;
