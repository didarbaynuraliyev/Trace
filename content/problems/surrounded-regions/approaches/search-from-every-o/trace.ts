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
  const queue = v.queue('queue  (cells of the current search)');
  const onEdge = (r: number, c: number) => r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (board[r][c] === 'X') grid.keep(r, c, 'muted');
  }
  const capture = board.map((row) => row.map(() => false));
  const explored = board.map((row) => row.map(() => false));
  let searches = 0;
  let steps = 0;
  let repeats = 0;
  vars.set('searches', 0).set('cells searched', 0).set('searched again', 0);
  yield v.frame(
    8,
    "X cells are faded. For every O, run a brand-new search to see whether its region reaches the edge. Captures are only written down for now, so no search sees a half-flipped board.",
  );

  let explainedEdge = false;
  let explainedRepeat = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c] !== 'O') continue;
      searches++;
      vars.set('searches', searches);

      if (onEdge(r, c)) {
        steps++;
        explored[r][c] = true;
        vars.set('cells searched', steps);
        grid.pointer('scan', r, c).keep(r, c, 'found').mark(r, c, 'active');
        yield v.frame(
          34,
          explainedEdge
            ? `${at(r, c)} is an O on the edge: its search returns true at its first cell`
            : `${at(r, c)} is an O, so reachesEdge${at(r, c)} starts a search. The very first cell it takes from the queue is on the edge, so it returns true: this O stays.`,
        );
        explainedEdge = true;
        continue;
      }

      const seen = board.map((row) => row.map(() => false));
      const pending: Cell[] = [[r, c]];
      const touched: Cell[] = [];
      seen[r][c] = true;
      queue.push(at(r, c));
      grid.pointer('scan', r, c).mark(r, c, 'active');
      yield v.frame(
        10,
        `${at(r, c)} is an O away from the edge. reachesEdge${at(r, c)} allocates a new seen array and starts a search from it.`,
      );

      let reached = false;
      while (pending.length > 0) {
        const [cr, cc] = pending.shift()!;
        queue.shift();
        steps++;
        const again = explored[cr][cc];
        if (again) repeats++;
        explored[cr][cc] = true;
        touched.push([cr, cc]);
        vars.set('cells searched', steps).set('searched again', repeats).mark(again ? 'searched again' : 'cells searched', again ? 'bad' : 'active');
        for (const [a, b] of touched) grid.mark(a, b, 'compare');
        grid.pointer('cell', cr, cc).mark(cr, cc, again ? 'bad' : 'active');
        if (onEdge(cr, cc)) {
          reached = true;
          yield v.frame(
            34,
            `Take ${at(cr, cc)}: it is on the edge, so ${at(r, c)} can reach it and reachesEdge returns true. ${at(r, c)} stays an O.`,
          );
          break;
        }
        const fresh = DIRECTIONS.map(([dr, dc]): Cell => [cr + dr, cc + dc]).filter(
          ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === 'O' && !seen[nr][nc],
        );
        for (const [nr, nc] of fresh) {
          seen[nr][nc] = true;
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
        }
        const repeatNote =
          again && !explainedRepeat
            ? ` An earlier search already walked ${at(cr, cc)} (red), but this search has its own seen array, so it walks it again.`
            : '';
        if (repeatNote) explainedRepeat = true;
        yield v.frame(
          fresh.length > 0 ? 41 : 32,
          fresh.length > 0
            ? `Take ${at(cr, cc)}: not on the edge. Queue its unseen O neighbours ${listOf(fresh)}.${repeatNote}`
            : `Take ${at(cr, cc)}: not on the edge, and no unseen O next to it.${repeatNote}`,
        );
      }
      while (queue.length > 0) queue.shift();
      grid.pointer('cell', null);
      if (!reached) {
        capture[r][c] = true;
        grid.keep(r, c, 'bad').mark(r, c, 'active');
        for (const [a, b] of touched) grid.mark(a, b, 'compare');
        yield v.frame(
          11,
          `The queue ran dry after ${touched.length} cell${touched.length === 1 ? '' : 's'} (${listOf(touched)}) without touching the edge, so reachesEdge returns false. Write down capture${at(r, c)} = true.`,
        );
      } else {
        grid.keep(r, c, 'found');
      }
    }
  }
  grid.pointer('scan', null);

  const flipped: Cell[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!capture[r][c]) continue;
      board[r][c] = 'X';
      flipped.push([r, c]);
      grid.set(r, c, 'X').keep(r, c, 'bad').mark(r, c, 'active');
    }
  }
  if (flipped.length > 0) {
    yield v.frame(18, `Second pass: every O marked for capture, ${listOf(flipped)}, becomes X.`);
  }

  vars.mark('cells searched', 'bad');
  yield v.frame(
    null,
    searches === 0
      ? 'There is no O on the board, so nothing is searched and nothing changes.'
      : `Done. ${searches} searches took ${steps} cells off a queue${repeats > 0 ? `, ${repeats} of them cells an earlier search had already walked` : ''}. A fenced region of k cells is searched from each of its k cells, k² steps in all, while the flood from the border never enters a fenced region.`,
  );
  return board;
}

const trace: TraceFn<{ board: string[][] }> = (input, v) => capped(run(input, v));

export default trace;
