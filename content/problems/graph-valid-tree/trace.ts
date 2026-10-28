import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const listOf = (nodes: number[]) => (nodes.length === 1 ? String(nodes[0]) : `${nodes.slice(0, -1).join(', ')} and ${nodes[nodes.length - 1]}`);

const trace: TraceFn<{ n: number; edges: number[][] }> = function* ({ n, edges }, v) {
  const input = v.graph('graph  (faded edges are not processed yet)');
  const forest = v.graph('parent pointers  (x → parent[x]; no arrow out = a root)', { directed: true });
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  for (let i = 0; i < n; i++) {
    input.node(i);
    forest.node(i);
  }
  for (const [a, b] of edges) input.edge(a, b).keepEdge(a, b, 'muted');

  const m = edges.length;
  if (m !== n - 1) {
    yield* show(6, `A tree on ${n} node${n === 1 ? '' : 's'} has exactly ${n - 1} edge${n - 1 === 1 ? '' : 's'}, but there ${m === 1 ? 'is' : 'are'} ${m}.`);
    yield v.frame(
      7,
      m < n - 1
        ? `Each edge merges at most two pieces into one. Starting from ${n} separate nodes, ${m} edge${m === 1 ? '' : 's'} leave${m === 1 ? 's' : ''} at least ${n - m} pieces, so the graph can't be connected: return false.`
        : `Once ${n - 1} edges have connected everything, every extra edge joins two nodes that are already connected and closes a cycle. Return false.`,
    );
    return false;
  }
  yield* show(6, `A tree on ${n} node${n === 1 ? '' : 's'} has exactly ${n - 1} edge${n - 1 === 1 ? '' : 's'}, and there ${m === 1 ? 'is' : 'are'} ${m}. With the right count, the only thing left that can go wrong is a cycle.`);

  const parent = Array.from({ length: n }, (_, i) => i);
  const rank = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) forest.badge(i, 'rank 0');
  yield* show(12, "Every node starts as its own group: parent[x] = x, drawn as no arrow at all. Each root's badge is its rank, a bound on how tall its tree is.");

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
        24,
        `Path compression: on the way back, ${listOf(moved)} ${moved.length === 1 ? 'is' : 'are'} pointed straight at root ${root}, so the next find from there takes one hop`,
      );
    }
    return root;
  }

  let labelled = false;
  for (const [a, b] of edges) {
    input.keepEdge(a, b, 'active').keep([a, b], 'active');
    forest.pointer('rootA', null).pointer('rootB', null).mark([a, b], 'active');
    const separate = parent[a] === a && parent[b] === b;
    let rootA = a;
    let rootB = b;
    if (separate) {
      forest.mark([a, b], 'found').pointer('rootA', a).pointer('rootB', b);
      yield* show(31, `Edge ${a}–${b}. Neither end has an arrow out, so each is the root of its own group and the edge joins two separate groups.`);
    } else {
      yield* show(15, `Edge ${a}–${b}. If ${a} and ${b} are already in the same group, this edge would close a cycle. Find the root of each end.`);
      rootA = yield* find(a, 30, 'rootA');
      rootB = yield* find(b, 31, 'rootB');
    }
    const lead = separate ? '' : 'Different roots, so the groups are separate. ';

    if (rootA === rootB) {
      input.keepEdge(a, b, 'bad');
      forest.mark(rootA, 'bad');
      const insight: boolean = !labelled;
      labelled = true;
      yield* show(
        33,
        `Both ends lead to root ${rootA}, so ${a} and ${b} were already connected by earlier edges. Adding ${a}–${b} closes a cycle.`,
        insight ? 'insight' : undefined,
      );
      input.keep([a, b], null);
      yield v.frame(16, `A tree has no cycles, so return false. The wasted edge also means some node can never be connected with only ${n - 1} edges.`);
      return false;
    }

    let child: number;
    let top: number;
    let line: number;
    let note: string;
    if (rank[rootA] < rank[rootB]) {
      parent[rootA] = rootB;
      [child, top, line] = [rootA, rootB, 36];
      note = `${lead}${rootA}'s tree has the lower rank (${rank[rootA]} < ${rank[rootB]}), so hang it under ${rootB}: the merged tree gets no taller.`;
    } else if (rank[rootA] > rank[rootB]) {
      parent[rootB] = rootA;
      [child, top, line] = [rootB, rootA, 38];
      note = `${lead}${rootB}'s tree has the lower rank (${rank[rootB]} < ${rank[rootA]}), so hang it under ${rootA}: the merged tree gets no taller.`;
    } else {
      parent[rootB] = rootA;
      rank[rootA]++;
      [child, top, line] = [rootB, rootA, 40];
      note = `${lead}Both trees have rank ${rank[rootA] - 1}, so hang ${rootB} under ${rootA}. That can make ${rootA}'s tree one level taller, so its rank becomes ${rank[rootA]}.`;
    }
    forest.edge(child, top).markEdge(child, top, 'found').badge(child, null).badge(top, `rank ${rank[top]}`).mark(child, 'active').mark(top, 'found');
    input.keepEdge(a, b, 'found');
    yield* show(line, note);
    input.keep([a, b], null);
  }

  forest.pointer('rootA', null).pointer('rootB', null);
  yield v.frame(
    19,
    m === 0
      ? 'A single node with no edges is already a tree: return true.'
      : `All ${m} edges joined two different groups, so there is no cycle. ${n - 1} edges without a cycle connect all ${n} nodes into one tree: return true.`,
  );
  return true;
};

export default trace;
