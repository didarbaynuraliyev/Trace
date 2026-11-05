import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function* run({ grid }: { grid: string[][] }, v: Viz): Generator<Frame, number, void> {
  const rows = grid.length;
  const cols = grid[0].length;
  const at = (id: number) => `(${Math.floor(id / cols)},${id % cols})`;
  const board = v.grid('grid', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const forest = v.graph('parent pointers  (arrow = parent; a cell with no arrow out is the root of its island)', {
    directed: true,
  });
  const parent: number[] = new Array<number>(rows * cols).fill(0);
  const rank: number[] = new Array<number>(rows * cols).fill(0);
  const land: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '1') {
        board.keep(r, c, 'muted');
        continue;
      }
      land.push(r * cols + c);
      forest.node(r * cols + c, `${r},${c}`, { x: c, y: -r }).keep(r * cols + c, 'muted');
    }
  }
  let islands = 0;
  vars.set('islands', 0);
  yield v.frame(
    10,
    land.length > 0
      ? "Water is faded. Every land cell will start as an island of its own; each time two neighbouring cells turn out to be in different islands, merge them and count one island fewer."
      : 'There is no land at all, so no cell ever becomes an island.',
  );

  function* find(x: number, name: string): Generator<Frame, number, void> {
    const path = [x];
    while (parent[path[path.length - 1]] !== path[path.length - 1]) path.push(parent[path[path.length - 1]]);
    const root = path[path.length - 1];
    const moved = path.slice(0, -2);
    if (moved.length > 0) {
      for (let i = 0; i + 1 < path.length; i++) forest.markEdge(path[i], path[i + 1], 'active');
      forest.mark(path, 'compare').mark(root, 'found').pointer(name, root);
      yield v.frame(31, `find${at(x)} follows the arrows ${path.map(at).join(' → ')} to the root ${at(root)}`);
      for (const node of moved) {
        forest.removeEdge(node, parent[node]);
        parent[node] = root;
        forest.edge(node, root).markEdge(node, root, 'found');
      }
      forest.mark(moved, 'active').mark(root, 'found').pointer(name, root);
      yield v.frame(
        32,
        `Path compression: ${moved.map(at).join(', ')} now point${moved.length === 1 ? 's' : ''} straight at ${at(root)}, so the next find from there is one hop`,
      );
    }
    return root;
  }

  function* union(a: number, b: number, side: string): Generator<Frame, boolean, void> {
    const [br, bc] = [Math.floor(b / cols), b % cols];
    const [ar, ac] = [Math.floor(a / cols), a % cols];
    const rootA = yield* find(a, 'rootA');
    const rootB = yield* find(b, 'rootB');
    const describe = (x: number, root: number) => (x === root ? `${at(x)} is its own root` : `${at(x)} leads to root ${at(root)}`);
    board.mark(ar, ac, 'active').mark(br, bc, 'compare');
    forest.pointer('rootA', rootA).pointer('rootB', rootB).mark(a, 'active').mark(b, 'compare');
    if (rootA === rootB) {
      forest.mark(rootA, 'found');
      yield v.frame(
        41,
        `The cell ${side}, ${at(b)}, is land, but both cells already lead to root ${at(rootA)}: they are in the same island, and this edge only closes a loop inside it. union returns false and the count stays ${islands}.`,
      );
      return false;
    }
    let child: number;
    let top: number;
    let line: number;
    let why: string;
    if (rank[rootA] < rank[rootB]) {
      parent[rootA] = rootB;
      [child, top, line] = [rootA, rootB, 44];
      why = `${at(rootA)}'s tree has the lower rank, so it hangs under ${at(rootB)}`;
    } else if (rank[rootA] > rank[rootB]) {
      parent[rootB] = rootA;
      [child, top, line] = [rootB, rootA, 46];
      why = `${at(rootB)}'s tree has the lower rank, so it hangs under ${at(rootA)}`;
    } else {
      parent[rootB] = rootA;
      rank[rootA]++;
      [child, top, line] = [rootB, rootA, 48];
      why = `equal ranks, so ${at(rootB)} hangs under ${at(rootA)} and ${at(rootA)}'s rank grows to ${rank[rootA]}`;
    }
    forest
      .edge(child, top)
      .markEdge(child, top, 'found')
      .badge(child, null)
      .badge(top, `rank ${rank[top]}`)
      .mark(child, 'active')
      .mark(top, 'found');
    yield v.frame(
      line,
      `The cell ${side}, ${at(b)}, is land too. ${describe(a, rootA)} and ${describe(b, rootB)}: different roots, so two islands touch here. Merge them: ${why}.`,
    );
    return true;
  }

  let bridged = false;
  for (const id of land) {
    const [r, c] = [Math.floor(id / cols), id % cols];
    parent[id] = id;
    islands++;
    board.pointer('scan', r, c).mark(r, c, 'active');
    forest.keep(id, null).badge(id, 'rank 0').mark(id, 'active');
    forest.pointer('rootA', null).pointer('rootB', null);
    vars.set('islands', islands).mark('islands', 'active');
    yield v.frame(18, `${at(id)} is land. For now it is an island of its own, its own root, so islands = ${islands}.`);

    let merges = 0;
    if (r > 0 && grid[r - 1][c] === '1') {
      if (yield* union(id, id - cols, 'above')) {
        islands--;
        merges++;
        vars.set('islands', islands).mark('islands', 'active');
        yield v.frame(20, `Two islands became one, so islands = ${islands}`);
      }
    }
    if (c > 0 && grid[r][c - 1] === '1') {
      if (yield* union(id, id - 1, 'to the left')) {
        islands--;
        merges++;
        vars.set('islands', islands).mark('islands', 'active');
        yield v.frame(
          23,
          merges === 2 && !bridged
            ? `Two islands became one, so islands = ${islands}. ${at(id)} turned out to be a bridge: the cells above and to the left looked like separate islands until now.`
            : `Two islands became one, so islands = ${islands}`,
        );
        if (merges === 2) bridged = true;
      }
    }
    board.keep(r, c, 'done');
  }

  board.pointer('scan', null);
  forest.pointer('rootA', null).pointer('rootB', null);
  const roots = land.filter((id) => parent[id] === id);
  forest.keep(roots, 'found');
  vars.mark('islands', 'found');
  yield v.frame(
    27,
    `Every cell has been scanned. Each island has exactly one root left (green), so there ${islands === 1 ? 'is 1 island' : `are ${islands} islands`}. The parent and rank arrays held ${rows * cols} slots each to get there.`,
  );
  return islands;
}

const trace: TraceFn<{ grid: string[][] }> = (input, v) => capped(run(input, v));

export default trace;
