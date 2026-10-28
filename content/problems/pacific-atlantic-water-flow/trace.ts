import type { Frame, GridHandle, TraceFn, Viz } from '@viz';

type Cell = [number, number];

interface Ocean {
  name: 'Pacific' | 'Atlantic';
  reached: boolean[][];
  pending: Cell[];
  queue: ReturnType<Viz['queue']>;
  view: GridHandle;
}

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const list = (cells: Cell[]) =>
  cells.length === 1 ? at(...cells[0]) : `${cells.slice(0, -1).map(([r, c]) => at(r, c)).join(', ')} and ${at(...cells[cells.length - 1])}`;

function reach(ocean: Ocean, r: number, c: number): boolean {
  if (ocean.reached[r][c]) return false;
  ocean.reached[r][c] = true;
  ocean.pending.push([r, c]);
  ocean.queue.push(at(r, c));
  ocean.view.keep(r, c, 'found');
  return true;
}

function* climb(ocean: Ocean, heights: number[][], v: Viz, state: { labelled: boolean; lowShown: boolean }): Generator<Frame, void, void> {
  const rows = heights.length;
  const cols = heights[0].length;
  yield v.frame(
    ocean.name === 'Pacific' ? 19 : 20,
    `Now search outward from the ${ocean.name} border cells. Step only to a neighbour that is at least as high: rain there could run down into the current cell and on to the ${ocean.name}.`,
  );
  while (ocean.pending.length > 0) {
    const [r, c] = ocean.pending.shift()!;
    ocean.queue.shift();
    const height = heights[r][c];
    const added: Cell[] = [];
    let lower: Cell | null = null;
    for (const [dr, dc] of DIRECTIONS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (heights[nr][nc] >= height) {
        if (reach(ocean, nr, nc)) added.push([nr, nc]);
      } else if (!ocean.reached[nr][nc] && !lower) lower = [nr, nc];
    }
    ocean.view.pointer('cell', r, c).mark(r, c, 'active');
    for (const [a, b] of added) ocean.view.mark(a, b, 'compare');
    let note =
      added.length === 0
        ? `${at(r, c)}, height ${height}: no new neighbour is at least as high`
        : added.length === 1
          ? `${at(r, c)}, height ${height}: ${at(...added[0])} is ${heights[added[0][0]][added[0][1]]} ≥ ${height}, so its rain can reach the ${ocean.name} through ${at(r, c)}`
          : `${at(r, c)}, height ${height}: ${list(added)} are at least ${height}, so their rain can reach the ${ocean.name} through ${at(r, c)}`;
    if (lower && !state.lowShown) {
      state.lowShown = true;
      ocean.view.mark(lower[0], lower[1], 'bad');
      note += `. ${at(...lower)} is lower (${heights[lower[0]][lower[1]]} < ${height}), and water cannot flow uphill into ${at(r, c)}, so it is not added here.`;
    }
    const insight = added.length > 0 && !state.labelled;
    if (insight) {
      state.labelled = true;
      const [a, b] = added[0];
      note = `${at(r, c)} drains into the ${ocean.name} and has height ${height}. ${at(a, b)} is ${heights[a][b]}, at least as high, so rain on ${at(a, b)} can run down to ${at(r, c)} and on into the ${ocean.name}. Climbing uphill from the coast finds every such cell.`;
    }
    yield v.frame(added.length > 0 ? 47 : 41, note, insight ? 'insight' : undefined);
  }
  ocean.view.pointer('cell', null);
}

const trace: TraceFn<{ heights: number[][] }> = function* ({ heights }, v) {
  const rows = heights.length;
  const cols = heights[0].length;
  const labels = { rowLabels: indices(rows), colLabels: indices(cols) };
  const pacific: Ocean = {
    name: 'Pacific',
    reached: heights.map((row) => row.map(() => false)),
    pending: [],
    view: v.grid('can drain into the Pacific  (top and left edges)', heights, labels),
    queue: v.queue('pacificQueue'),
  };
  const atlantic: Ocean = {
    name: 'Atlantic',
    reached: heights.map((row) => row.map(() => false)),
    pending: [],
    view: v.grid('can drain into the Atlantic  (bottom and right edges)', heights, labels),
    queue: v.queue('atlanticQueue'),
  };
  const result = v.array('both oceans  [r, c]', []);
  const state = { labelled: false, lowShown: false };
  yield v.frame(10, 'Following rain downhill from every cell repeats a lot of work. Turn it around: start at each coast and climb uphill.');

  for (let r = 0; r < rows; r++) {
    reach(pacific, r, 0);
    reach(atlantic, r, cols - 1);
  }
  yield v.frame(13, 'Every cell in the left column drains straight into the Pacific, and every cell in the right column into the Atlantic');
  for (let c = 0; c < cols; c++) {
    reach(pacific, 0, c);
    reach(atlantic, rows - 1, c);
  }
  yield v.frame(17, 'The top row drains into the Pacific and the bottom row into the Atlantic. These border cells start the two searches.');

  yield* climb(pacific, heights, v, state);
  yield* climb(atlantic, heights, v, state);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (pacific.reached[r][c] && !atlantic.reached[r][c]) pacific.view.keep(r, c, 'done');
      if (atlantic.reached[r][c] && !pacific.reached[r][c]) atlantic.view.keep(r, c, 'done');
    }
  }
  yield v.frame(21, 'Cells that only one search reached are greyed out. A cell is an answer only if it is green in both grids.');

  const both: number[][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!pacific.reached[r][c] || !atlantic.reached[r][c]) continue;
      both.push([r, c]);
      result.push(`[${r},${c}]`).mark(both.length - 1, 'found');
      pacific.view.mark(r, c, 'active');
      atlantic.view.mark(r, c, 'active');
      yield v.frame(25, `${at(r, c)} was reached from both coasts, so rain falling there can flow into both oceans`);
    }
  }
  yield v.frame(29, `${both.length} cell${both.length === 1 ? '' : 's'} can drain into both oceans`);
  return both;
};

export default trace;
