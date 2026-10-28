import type { TraceFn } from '@viz';

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function components(grid: string[][]): number[][] {
  const id = grid.map((row) => row.map(() => 0));
  let next = 0;
  grid.forEach((row, r) =>
    row.forEach((cell, c) => {
      if (cell !== '1' || id[r][c]) return;
      next++;
      const stack = [[r, c]];
      id[r][c] = next;
      while (stack.length) {
        const [a, b] = stack.pop()!;
        for (const [da, db] of DIRECTIONS) {
          const [x, y] = [a + da, b + db];
          if (grid[x]?.[y] === '1' && !id[x][y]) {
            id[x][y] = next;
            stack.push([x, y]);
          }
        }
      }
    }),
  );
  return id;
}

const trace: TraceFn<{ grid: string[][] }> = function* ({ grid }, v) {
  const rows = grid.length;
  const cols = grid[0].length;
  const board = v.grid('grid', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const queue = v.queue('queue  (sunk land whose neighbours are not checked yet)');
  const owner: number[][] = grid.map((row) => row.map(() => 0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (grid[r][c] === '0') board.keep(r, c, 'muted');
  }
  let islands = 0;
  vars.set('islands', 0);
  yield v.frame(6, 'Water is faded. Scan the grid row by row, looking for land that no island has claimed yet.');

  const group = components(grid);
  let skipShown = false;
  let labelled = false;
  let explained = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== '1') {
        if (!skipShown && owner[r][c] > 0) {
          skipShown = true;
          board.pointer('scan', r, c).mark(r, c, 'active');
          yield v.frame(10, `${at(r, c)} was sunk while exploring island ${owner[r][c]}, so the scan skips it instead of counting that island again`);
        }
        continue;
      }

      islands++;
      grid[r][c] = '0';
      owner[r][c] = islands;
      const cells: [number, number][] = [[r, c]];
      const pending: [number, number][] = [[r, c]];
      queue.push(at(r, c));
      board.pointer('scan', r, c).set(r, c, '0').keep(r, c, 'found').mark(r, c, 'active');
      vars.set('islands', islands).mark('islands', 'active');
      yield v.frame(12, `${at(r, c)} is land that nobody has claimed: it starts island ${islands}. Sink it to '0' and queue it so the rest of the island can be found.`);

      while (pending.length > 0) {
        const [cr, cc] = pending.shift()!;
        queue.shift();
        const fresh = DIRECTIONS.map(([dr, dc]) => [cr + dr, cc + dc]).filter(
          ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === '1',
        );
        const corner = [
          [cr - 1, cc - 1],
          [cr - 1, cc + 1],
          [cr + 1, cc - 1],
          [cr + 1, cc + 1],
        ].find(([dr, dc]) => dr >= 0 && dr < rows && dc >= 0 && dc < cols && group[dr][dc] > 0 && group[dr][dc] !== group[cr][cc]);
        const aside = corner ? ` ${at(corner[0], corner[1])} only touches it at a corner, which does not connect land.` : '';
        board.pointer('cell', cr, cc).mark(cr, cc, 'active');
        if (corner) board.mark(corner[0], corner[1], 'bad');
        yield v.frame(
          17,
          fresh.length > 0
            ? `Take ${at(cr, cc)} from the queue and look up, down, left and right for land that is still '1'.${aside}`
            : `Take ${at(cr, cc)} from the queue. Its neighbours are water, off the grid or already sunk, so nothing new joins.${aside}`,
        );
        for (const [nr, nc] of fresh) {
          grid[nr][nc] = '0';
          owner[nr][nc] = islands;
          cells.push([nr, nc]);
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
          board.set(nr, nc, '0').keep(nr, nc, 'found').mark(nr, nc, 'compare').mark(cr, cc, 'active');
          yield v.frame(
            22,
            explained
              ? `${at(nr, nc)} is land next to ${at(cr, cc)}: sink it and queue it`
              : `${at(nr, nc)} shares an edge with ${at(cr, cc)}, so it is part of island ${islands}. Sink it now, as it is queued, so no other cell can queue it a second time.`,
          );
          explained = true;
        }
      }

      board.pointer('cell', null);
      const insight = !labelled;
      labelled = true;
      yield v.frame(
        16,
        cells.length === 1
          ? `The queue is empty: island ${islands} is a single cell and it is sunk, so the scan can never count it again`
          : `The queue is empty: all ${cells.length} cells of island ${islands} are sunk, so the scan can never count this island again`,
        insight ? 'insight' : undefined,
      );
      for (const [a, b] of cells) board.keep(a, b, 'done');
    }
  }

  board.pointer('scan', null);
  vars.mark('islands', 'found');
  yield v.frame(29, `Every cell has been scanned. Each island was counted exactly once, when its first cell was found: ${plural(islands, 'island')}.`);
  return islands;
};

export default trace;
