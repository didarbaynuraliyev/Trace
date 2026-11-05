import type { Frame, TraceFn, Viz } from '@viz';

type Cell = [number, number];

const LIMIT = 1500;
const DIRECTIONS: Cell[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const listOf = (cells: Cell[]) => cells.map(([r, c]) => at(r, c)).join(', ');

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

function* run({ board }: { board: string[][] }, v: Viz): Generator<Frame, string[][], void> {
  const rows = board.length;
  const cols = board[0].length;
  const grid = v.grid('board', board, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const queue = v.queue('queue  (cells of this region not taken yet)');
  const regionView = v.array('region  (every cell of the current region)', []);
  const onEdge = (r: number, c: number) => r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (board[r][c] === 'X') grid.keep(r, c, 'muted');
  }
  const seen = board.map((row) => row.map(() => false));
  let regions = 0;
  let captured = 0;
  vars.set('touchesEdge', false);
  yield v.frame(
    7,
    'X cells are faded. A separate seen matrix records which O cells already belong to a searched region. Each region gets one search that collects its cells and checks whether any of them is on the edge.',
  );

  let explainedKeepGoing = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c] !== 'O' || seen[r][c]) continue;
      regions++;
      const region: Cell[] = [];
      const pending: Cell[] = [[r, c]];
      let touchesEdge = false;
      seen[r][c] = true;
      queue.push(at(r, c));
      regionView.setAll([]);
      vars.set('touchesEdge', false).mark('touchesEdge', 'active');
      grid.pointer('scan', r, c).keep(r, c, 'compare').mark(r, c, 'active');
      yield v.frame(
        17,
        regions === 1
          ? `${at(r, c)} is an O that no search has seen. It starts a new region: mark it seen, queue it, touchesEdge = false.`
          : `${at(r, c)} is an O outside every region searched so far, so it starts region ${regions}.`,
      );

      while (pending.length > 0) {
        const [cr, cc] = pending.shift()!;
        queue.shift();
        region.push([cr, cc]);
        regionView.push(at(cr, cc));
        const edge = onEdge(cr, cc);
        const first = edge && !touchesEdge;
        if (edge) touchesEdge = true;
        const fresh = DIRECTIONS.map(([dr, dc]): Cell => [cr + dr, cc + dc]).filter(
          ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === 'O' && !seen[nr][nc],
        );
        grid.pointer('cell', cr, cc).mark(cr, cc, 'active');
        vars.set('touchesEdge', touchesEdge).mark('touchesEdge', first ? 'found' : 'active');
        let note = `Take ${at(cr, cc)} and add it to region (${region.length} cell${region.length === 1 ? '' : 's'}).`;
        if (first) {
          note += ` It is on the edge, so touchesEdge = true.`;
          if (!explainedKeepGoing && (fresh.length > 0 || pending.length > 0)) {
            note += ' The search keeps going anyway: every cell of the region must be marked seen, or the scan would start another search inside it.';
            explainedKeepGoing = true;
          }
        }
        yield v.frame(first ? 22 : 20, note);

        if (fresh.length === 0) continue;
        for (const [nr, nc] of fresh) {
          seen[nr][nc] = true;
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
          grid.keep(nr, nc, 'compare').mark(nr, nc, 'compare');
        }
        grid.mark(cr, cc, 'active');
        yield v.frame(29, `${listOf(fresh)} ${fresh.length === 1 ? 'is an unseen O' : 'are unseen O cells'} next to ${at(cr, cc)}: same region, mark seen and queue`);
      }

      grid.pointer('cell', null);
      if (touchesEdge) {
        for (const [a, b] of region) grid.keep(a, b, 'found');
        vars.mark('touchesEdge', 'found');
        yield v.frame(
          33,
          `Region ${regions} is complete with ${region.length} cell${region.length === 1 ? '' : 's'}, and touchesEdge is true, so it is not surrounded. Leave it as it is.`,
        );
      } else {
        for (const [a, b] of region) {
          board[a][b] = 'X';
          grid.set(a, b, 'X').keep(a, b, 'bad').mark(a, b, 'active');
        }
        captured += region.length;
        vars.mark('touchesEdge', 'bad');
        yield v.frame(
          35,
          `Region ${regions} is complete and touchesEdge is still false: ${region.length === 1 ? `${listOf(region)} is not on the edge` : `none of ${listOf(region)} is on the edge`}. It is fenced in, so every cell in the region list becomes X.`,
        );
      }
    }
  }

  grid.pointer('scan', null);
  regionView.setAll([]);
  yield v.frame(
    null,
    regions === 0
      ? 'There is no O on the board, so there is no region to search and nothing changes.'
      : `Done. ${regions} region${regions === 1 ? '' : 's'}, each searched once, ${captured} cell${captured === 1 ? '' : 's'} captured. It took a seen matrix of ${rows * cols} cells and a list per region; the border flood marks safe cells in the board itself.`,
  );
  return board;
}

const trace: TraceFn<{ board: string[][] }> = (input, v) => capped(run(input, v));

export default trace;
