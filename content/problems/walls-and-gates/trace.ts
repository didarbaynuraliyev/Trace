import type { TraceFn } from '@viz';

const EMPTY = 2147483647;
const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const show = (value: number) => (value === EMPTY ? '∞' : value);
const steps = (n: number) => `${n} step${n === 1 ? '' : 's'}`;

const trace: TraceFn<{ rooms: number[][] }> = function* ({ rooms }, v) {
  const rows = rooms.length;
  const cols = rooms[0].length;
  const board = v.grid('rooms  (∞ = 2147483647, an empty room)', rooms.map((row) => row.map(show)), {
    rowLabels: indices(rows),
    colLabels: indices(cols),
  });
  const queue = v.queue('queue  (cell = its distance)');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (rooms[r][c] === -1) board.keep(r, c, 'muted');
  }
  yield v.frame(8, 'Walls are faded. Instead of searching from each gate separately, put every gate in one queue and search from all of them at once.');

  const pending: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rooms[r][c] !== 0) continue;
      pending.push([r, c]);
      queue.push(`${at(r, c)}=0`);
      board.keep(r, c, 'compare').mark(r, c, 'active');
      yield v.frame(12, `${at(r, c)} is a gate, 0 steps from itself: queue it`);
    }
  }

  let filled = 0;
  let level = 0;
  let labelled = false;
  let skipShown = false;
  while (pending.length > 0) {
    const [r, c] = pending.shift()!;
    queue.shift();
    const next = rooms[r][c] + 1;
    const around = DIRECTIONS.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols);
    const fresh = around.filter(([nr, nc]) => rooms[nr][nc] === EMPTY);
    const claimed = around.find(([nr, nc]) => rooms[nr][nc] > 0 && rooms[nr][nc] !== EMPTY);
    board.pointer('cell', r, c).mark(r, c, 'active');
    let note = fresh.length > 0
      ? `Take ${at(r, c)}, ${steps(rooms[r][c])} from a gate. Any empty room next to it is ${steps(next)} away.`
      : `Take ${at(r, c)}. None of its neighbours is an empty room, so nothing new is reached.`;
    if (claimed && !skipShown) {
      skipShown = true;
      board.mark(claimed[0], claimed[1], 'compare');
      note += ` ${at(claimed[0], claimed[1])} already holds ${rooms[claimed[0]][claimed[1]]}, so it is skipped: a room with a value was reached earlier, by a path that is at least as short.`;
    }
    yield v.frame(18, note);

    for (const [nr, nc] of fresh) {
      rooms[nr][nc] = next;
      pending.push([nr, nc]);
      queue.push(`${at(nr, nc)}=${next}`);
      board.set(nr, nc, next).keep(nr, nc, 'compare').mark(nr, nc, 'found').mark(r, c, 'active');
      const insight = !labelled && next > level && level > 0;
      if (insight) labelled = true;
      level = Math.max(level, next);
      const text = insight
        ? `${at(nr, nc)} gets ${next}. Every room 1 step from any gate was filled before this one, because the queue hands out cells in order of distance. That is why the first value a room gets is always its shortest.`
        : filled === 0
          ? `${at(nr, nc)} still says ∞, so this is the first time any gate reaches it: set it to ${next} and queue it`
          : `${at(nr, nc)} was ∞: set it to ${next} and queue it`;
      filled++;
      yield v.frame(23, text, insight ? 'insight' : undefined);
    }
    board.keep(r, c, 'done');
  }

  board.pointer('cell', null);
  const unreachable: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (rooms[r][c] === EMPTY) unreachable.push([r, c]);
  }
  for (const [r, c] of unreachable) board.mark(r, c, 'bad');
  yield v.frame(
    28,
    unreachable.length > 0
      ? `The queue is empty. ${unreachable.map(([r, c]) => at(r, c)).join(', ')} never got reached, so ${unreachable.length === 1 ? 'it keeps' : 'they keep'} 2147483647.`
      : 'The queue is empty, so every room that any gate can reach now holds its shortest distance',
  );
  return rooms;
};

export default trace;
