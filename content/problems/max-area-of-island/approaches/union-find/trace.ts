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

function* run({ grid }: { grid: number[][] }, v: Viz): Generator<Frame, number, void> {
  const rows = grid.length;
  const cols = grid[0].length;
  const at = (id: number) => `(${Math.floor(id / cols)},${id % cols})`;
  const board = v.grid('grid', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const forest = v.graph('parent pointers  (arrow = parent; a root has no arrow out and holds its island size)', {
    directed: true,
  });
  const parent: number[] = new Array<number>(rows * cols).fill(0);
  const size: number[] = new Array<number>(rows * cols).fill(0);
  const land: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== 1) {
        board.keep(r, c, 'muted');
        continue;
      }
      land.push(r * cols + c);
      forest.node(r * cols + c, `${r},${c}`, { x: c, y: -r }).keep(r * cols + c, 'muted');
    }
  }
  let best = 0;
  vars.set('best', 0);
  yield v.frame(
    10,
    land.length > 0
      ? 'Water is faded. Each land cell starts as an island of size 1. Merging two touching islands adds their sizes at the new root, so a root always knows its island\'s area.'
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
      yield v.frame(32, `find${at(x)} follows the arrows ${path.map(at).join(' → ')} to the root ${at(root)}`);
      for (const node of moved) {
        forest.removeEdge(node, parent[node]);
        parent[node] = root;
        forest.edge(node, root).markEdge(node, root, 'found');
      }
      forest.mark(moved, 'active').mark(root, 'found').pointer(name, root);
      yield v.frame(
        33,
        `Path compression: ${moved.map(at).join(', ')} now point${moved.length === 1 ? 's' : ''} straight at ${at(root)}, so the next find from there is one hop`,
      );
    }
    return root;
  }

  function* union(a: number, b: number, side: string): Generator<Frame, void, void> {
    const [ar, ac] = [Math.floor(a / cols), a % cols];
    const [br, bc] = [Math.floor(b / cols), b % cols];
    let rootA = yield* find(a, 'rootA');
    let rootB = yield* find(b, 'rootB');
    board.mark(ar, ac, 'active').mark(br, bc, 'compare');
    forest.pointer('rootA', rootA).pointer('rootB', rootB).mark(a, 'active').mark(b, 'compare');
    if (rootA === rootB) {
      forest.mark(rootA, 'found');
      yield v.frame(
        42,
        `The cell ${side}, ${at(b)}, is land, but both cells already lead to root ${at(rootA)}, so they are in the same island and there is nothing to merge`,
      );
      return;
    }
    const swapped = size[rootA] < size[rootB];
    if (swapped) [rootA, rootB] = [rootB, rootA];
    parent[rootB] = rootA;
    const before = size[rootA];
    size[rootA] += size[rootB];
    forest
      .edge(rootB, rootA)
      .markEdge(rootB, rootA, 'found')
      .badge(rootB, null)
      .badge(rootA, `size ${size[rootA]}`)
      .mark(rootB, 'active')
      .mark(rootA, 'found')
      .pointer('rootA', null)
      .pointer('rootB', null);
    yield v.frame(
      50,
      `The cell ${side}, ${at(b)}, is land in a different island (roots ${at(rootA)} and ${at(rootB)}), so the islands merge. ${before === size[rootB] ? 'The sizes are equal, so' : 'The smaller tree,'} root ${at(rootB)}${before === size[rootB] ? '' : ` with size ${size[rootB]},`} hangs under ${at(rootA)}, whose size grows to ${before} + ${size[rootB]} = ${size[rootA]}.`,
    );
  }

  for (const id of land) {
    const [r, c] = [Math.floor(id / cols), id % cols];
    parent[id] = id;
    size[id] = 1;
    board.pointer('scan', r, c).mark(r, c, 'active');
    forest.keep(id, null).badge(id, 'size 1').mark(id, 'active');
    forest.pointer('rootA', null).pointer('rootB', null);
    yield v.frame(18, `${at(id)} is land: for now an island of its own, its own root, with size 1`);

    if (r > 0 && grid[r - 1][c] === 1) yield* union(id, id - cols, 'above');
    if (c > 0 && grid[r][c - 1] === 1) yield* union(id, id - 1, 'to the left');

    const root = yield* find(id, 'root');
    const area = size[root];
    board.keep(r, c, 'done');
    if (area > best) {
      const previous = best;
      best = area;
      vars.set('best', best).mark('best', 'active');
      forest.mark(root, 'found').pointer('rootA', null).pointer('rootB', null);
      yield v.frame(25, `${at(id)}'s island has root ${at(root)} with size ${area}, more than best = ${previous}, so best = ${area}`);
    }
  }

  board.pointer('scan', null);
  forest.pointer('rootA', null).pointer('rootB', null).pointer('root', null);
  const roots = land.filter((id) => parent[id] === id);
  forest.keep(roots, 'found');
  vars.mark('best', 'found');
  yield v.frame(
    28,
    land.length > 0
      ? `Every cell has been scanned. Each island has one root holding its size (${roots.map((x) => size[x]).join(', ')}), and the largest is ${best}. The parent and size arrays held ${rows * cols} slots each to get there.`
      : 'The scan found no land at all, so the largest area is 0.',
  );
  return best;
}

const trace: TraceFn<{ grid: number[][] }> = (input, v) => capped(run(input, v));

export default trace;
