import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const listOf = (nodes: number[]) => (nodes.length === 1 ? String(nodes[0]) : `${nodes.slice(0, -1).join(', ')} and ${nodes[nodes.length - 1]}`);

const trace: TraceFn<{ n: number; edges: number[][] }> = function* ({ n, edges }, v) {
  const input = v.graph('graph  (faded edges are not processed yet)');
  const forest = v.graph('parent pointers  (x → parent[x]; no arrow out = a root)', { directed: true });
  const vars = v.vars();
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  for (let i = 0; i < n; i++) {
    input.node(i);
    forest.node(i).badge(i, 'rank 0');
  }
  for (const [a, b] of edges) input.edge(a, b).keepEdge(a, b, 'muted');
  const parent = Array.from({ length: n }, (_, i) => i);
  const rank = new Array<number>(n).fill(0);
  let components = n;
  vars.set('components', components);
  yield* show(
    11,
    `Before any edge is used, each of the ${n} node${n === 1 ? ' is' : 's is'} its own component and the root of its own group (no arrow out). Every edge that joins two different groups will cut the count by one.`,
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

  let labelled = false;
  for (const [a, b] of edges) {
    input.keepEdge(a, b, 'active').keep([a, b], 'active');
    forest.pointer('rootA', null).pointer('rootB', null).mark([a, b], 'active');
    const separate = parent[a] === a && parent[b] === b;
    let rootA = a;
    let rootB = b;
    if (separate) {
      forest.mark([a, b], 'found').pointer('rootA', a).pointer('rootB', b);
      yield* show(29, `Edge ${a}–${b}. Neither end has an arrow out, so each is the root of its own group and the edge joins two separate components.`);
    } else {
      yield* show(13, `Edge ${a}–${b}. Does it join two different components? Find the root of each end and compare.`);
      rootA = yield* find(a, 28, 'rootA');
      rootB = yield* find(b, 29, 'rootB');
    }

    if (rootA === rootB) {
      input.keepEdge(a, b, 'done');
      forest.mark(rootA, 'compare');
      const insight: boolean = !labelled;
      labelled = true;
      yield* show(
        31,
        `Both ends lead to root ${rootA}: ${a} and ${b} are already in the same component, so this edge merges nothing and the count stays ${components}.`,
        insight ? 'insight' : undefined,
      );
      input.keep([a, b], null);
      continue;
    }

    const lead = separate ? '' : 'Different roots, so these are two components. ';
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
    components--;
    forest.edge(child, top).markEdge(child, top, 'found').badge(child, null).badge(top, `rank ${rank[top]}`).mark(child, 'active').mark(top, 'found');
    input.keepEdge(a, b, 'found');
    vars.set('components', components).mark('components', 'active');
    yield* show(line, `${note} Two components became one: ${components} left.`);
    input.keep([a, b], null);
  }

  forest.pointer('rootA', null).pointer('rootB', null);
  const roots: number[] = [];
  for (let i = 0; i < n; i++) if (parent[i] === i) roots.push(i);
  forest.keep(roots, 'found');
  vars.mark('components', 'found');
  yield v.frame(
    17,
    `Every edge has been processed. Each component still has exactly one root${roots.length <= 10 ? ` (${listOf(roots)})` : ''}, so there ${components === 1 ? 'is 1 component' : `are ${components} components`}.`,
  );
  return components;
};

export default trace;
