import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAGONALS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const listOf = (cells: [number, number][]) => cells.map(([r, c]) => at(r, c)).join(', ');

function reachable(board: string[][]): boolean[][] {
  const rows = board.length;
  const cols = board[0].length;
  const safe = board.map((row) => row.map(() => false));
  const stack: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const onEdge = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      if (onEdge && board[r][c] === 'O') {
        safe[r][c] = true;
        stack.push([r, c]);
      }
    }
  }
  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    for (const [dr, dc] of DIRECTIONS) {
      const [nr, nc] = [r + dr, c + dc];
      if (board[nr]?.[nc] === 'O' && !safe[nr][nc]) {
        safe[nr][nc] = true;
        stack.push([nr, nc]);
      }
    }
  }
  return safe;
}

const trace: TraceFn<{ board: string[][] }> = function* ({ board }, v) {
  const rows = board.length;
  const cols = board[0].length;
  const grid = v.grid('board  (S = an O that can reach the edge)', board, {
    rowLabels: indices(rows),
    colLabels: indices(cols),
  });
  const queue = v.queue('queue  (safe cells whose neighbours are not checked yet)');
  let frames = 0;
  function* show(line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (frames >= LIMIT) return;
    frames++;
    yield v.frame(line, note, label);
  }

  const safe = reachable(board);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (board[r][c] === 'X') grid.keep(r, c, 'muted');
  }
  yield* show(
    8,
    "X cells are faded. Checking every region for a fence is awkward, so ask the opposite question: which O's can reach the edge? Those can never be captured.",
  );

  const pending: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const onEdge = r === 0 || c === 0 || r === rows - 1 || c === cols - 1;
      if (!onEdge || board[r][c] !== 'O') continue;
      board[r][c] = 'S';
      pending.push([r, c]);
      queue.push(at(r, c));
      grid.set(r, c, 'S').keep(r, c, 'found').mark(r, c, 'active');
      yield* show(
        12,
        pending.length === 1
          ? `${at(r, c)} is an O on the edge, so no fence can close around it. Mark it S (safe) and queue it, so its neighbours get checked too.`
          : `${at(r, c)} is an O on the edge as well: mark it S and queue it`,
      );
    }
  }
  if (pending.length === 0) {
    yield* show(17, 'No O lies on the edge, so no O can be safe: whatever O cells exist are all fenced in');
  }

  let explained = false;
  let cornerShown = false;
  while (pending.length > 0) {
    const [r, c] = pending.shift()!;
    queue.shift();
    const fresh: [number, number][] = DIRECTIONS.map(([dr, dc]): [number, number] => [r + dr, c + dc]).filter(
      ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] === 'O',
    );
    const corner = cornerShown
      ? undefined
      : DIAGONALS.map(([dr, dc]) => [r + dr, c + dc]).find(([nr, nc]) => board[nr]?.[nc] === 'O' && !safe[nr][nc]);
    let aside = '';
    if (corner) {
      cornerShown = true;
      grid.mark(corner[0], corner[1], 'compare');
      aside = ` ${at(corner[0], corner[1])} touches it only at a corner, which does not connect cells, so the flood cannot spread there.`;
    }
    grid.pointer('cell', r, c).mark(r, c, 'active');
    yield* show(
      18,
      fresh.length > 0
        ? `Take ${at(r, c)} from the queue and look up, down, left and right for O's that are not marked yet.${aside}`
        : `Take ${at(r, c)}. None of its neighbours is an unmarked O, so the flood goes no further from here.${aside}`,
    );
    for (const [nr, nc] of fresh) {
      board[nr][nc] = 'S';
      pending.push([nr, nc]);
      queue.push(at(nr, nc));
      grid.set(nr, nc, 'S').keep(nr, nc, 'found').mark(nr, nc, 'compare').mark(r, c, 'active');
      yield* show(
        23,
        explained
          ? `${at(nr, nc)} is an O next to ${at(r, c)}: safe, mark it S and queue it`
          : `${at(nr, nc)} shares an edge with safe ${at(r, c)}, so it can reach the edge through it. It is safe too: mark it S now, as it is queued, so nothing queues it twice.`,
      );
      explained = true;
    }
  }
  grid.pointer('cell', null);

  const trapped: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (board[r][c] === 'O') trapped.push([r, c]);
  }
  for (const [r, c] of trapped) grid.keep(r, c, 'bad');
  yield* show(
    28,
    trapped.length > 0
      ? `The queue is empty, so the flood is over. ${trapped.length === 1 ? 'The O it never reached' : "The O's it never reached"}, ${listOf(trapped)}, ${trapped.length === 1 ? 'has' : 'have'} no path to the edge: exactly the surrounded cells.`
      : 'The queue is empty, so the flood is over. It reached every O, so every O can get to the edge and nothing will be captured.',
    'insight',
  );

  let captured = 0;
  for (let r = 0; r < rows; r++) {
    const flipped: [number, number][] = [];
    const restored: [number, number][] = [];
    for (let c = 0; c < cols; c++) {
      if (board[r][c] === 'O') flipped.push([r, c]);
      if (board[r][c] === 'S') restored.push([r, c]);
      board[r][c] = board[r][c] === 'S' ? 'O' : 'X';
      grid.set(r, c, board[r][c]);
    }
    if (flipped.length + restored.length === 0) continue;
    captured += flipped.length;
    for (const [fr, fc] of flipped) grid.mark(fr, fc, 'active');
    for (const [sr, sc] of restored) grid.mark(sr, sc, 'active');
    const parts: string[] = [];
    if (flipped.length > 0) parts.push(`${listOf(flipped)} never got marked, so ${flipped.length === 1 ? 'it is' : 'they are'} captured and become${flipped.length === 1 ? 's' : ''} X`);
    if (restored.length > 0) parts.push(`${listOf(restored)} ${restored.length === 1 ? 'was' : 'were'} S, so ${restored.length === 1 ? 'it goes' : 'they go'} back to O`);
    yield* show(30, `Row ${r}: ${parts.join('; ')}.`);
  }

  yield v.frame(
    30,
    captured > 0
      ? `Done. ${captured} fenced-in O${captured === 1 ? ' was' : "'s were"} captured (red), and every O that could reach the edge is still an O (green).`
      : 'Done. No region was fenced in, so the board has the same O cells it started with.',
  );
  return board;
};

export default trace;
