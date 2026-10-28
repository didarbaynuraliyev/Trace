import type { TraceFn } from '@viz';

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const list = (cells: number[][]) =>
  cells.length === 1 ? at(cells[0][0], cells[0][1]) : `${cells.slice(0, -1).map(([r, c]) => at(r, c)).join(', ')} and ${at(cells[cells.length - 1][0], cells[cells.length - 1][1])}`;

const trace: TraceFn<{ grid: number[][] }> = function* ({ grid }, v) {
  const rows = grid.length;
  const cols = grid[0].length;
  const board = v.grid('crate  (0 empty, 1 fresh, 2 rotten)', grid, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const queue = v.queue('queue  (rotten oranges that have not spread yet)');
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 0) board.keep(r, c, 'muted');
      if (grid[r][c] === 2) board.keep(r, c, 'bad');
    }
  }
  yield v.frame(5, 'Empty cells are faded and rotten oranges are red. First count the fresh oranges and collect every rotten one.');

  const pending: [number, number][] = [];
  let fresh = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 2) {
        pending.push([r, c]);
        queue.push(at(r, c));
      } else if (grid[r][c] === 1) fresh++;
    }
  }
  let minutes = 0;
  vars.set('minutes', 0).set('fresh', fresh).mark('fresh', 'active');
  yield v.frame(
    16,
    fresh === 0
      ? 'There are no fresh oranges at all, so nothing has to happen'
      : pending.length === 0
        ? `${fresh === 1 ? 'One orange is' : `${fresh} oranges are`} fresh, but nothing is rotten, so the rot can never start`
        : pending.length === 1
          ? `${fresh} fresh ${fresh === 1 ? 'orange' : 'oranges'} to spoil. The only rotten orange is queued, so it starts spreading in minute 1.`
          : `${fresh} fresh ${fresh === 1 ? 'orange' : 'oranges'} to spoil. All ${pending.length} rotten oranges are queued together, so they all start spreading in minute 1.`,
  );

  let labelled = false;
  while (fresh > 0 && pending.length > 0) {
    minutes++;
    const batch = pending.length;
    vars.set('minutes', minutes).mark('minutes', 'active');
    for (let i = 0; i < batch; i++) queue.mark(i, 'active');
    const insight = minutes === 2 && !labelled;
    if (insight) labelled = true;
    yield v.frame(
      18,
      minutes === 1
        ? `Minute 1 starts. ${batch === 1 ? 'The orange in the queue right now is the one that spreads' : `The ${batch} oranges in the queue right now are the ones that spread`} during this minute.`
        : `Minute ${minutes} starts. The queue holds exactly ${batch === 1 ? 'the one orange' : `the ${batch} oranges`} that went bad in minute ${minutes - 1}, so only ${batch === 1 ? 'it spreads' : 'they spread'} now. Anything spoiled now waits for minute ${minutes + 1}.`,
      insight ? 'insight' : undefined,
    );

    for (let k = batch; k > 0; k--) {
      const [r, c] = pending.shift()!;
      queue.shift();
      const spoiled: number[][] = [];
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr][nc] !== 1) continue;
        grid[nr][nc] = 2;
        pending.push([nr, nc]);
        queue.push(at(nr, nc));
        spoiled.push([nr, nc]);
      }
      fresh -= spoiled.length;
      board.pointer('orange', r, c).mark(r, c, 'active');
      for (const [nr, nc] of spoiled) board.set(nr, nc, 2).keep(nr, nc, 'bad').mark(nr, nc, 'compare');
      vars.set('fresh', fresh);
      if (spoiled.length > 0) vars.mark('fresh', 'active');
      yield v.frame(
        spoiled.length > 0 ? 32 : 20,
        spoiled.length > 0
          ? fresh === 0
            ? `${at(r, c)} spoils ${list(spoiled)}. That was the last fresh orange: fresh = 0.`
            : `${at(r, c)} spoils ${list(spoiled)}. ${spoiled.length === 1 ? 'It joins' : 'They join'} the back of the queue, so ${spoiled.length === 1 ? 'it spreads' : 'they spread'} next minute. fresh = ${fresh}.`
          : `${at(r, c)} has no fresh neighbour left to spoil`,
      );
      board.keep(r, c, 'done');
    }
  }

  board.pointer('orange', null);
  if (fresh > 0) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) if (grid[r][c] === 1) board.mark(r, c, 'bad');
    }
    yield v.frame(23, `Nothing rotten is left to spread, but ${fresh} fresh ${fresh === 1 ? 'orange is' : 'oranges are'} cut off from the rot. They can never spoil, so return -1.`);
    return -1;
  }
  vars.mark('minutes', 'found');
  yield v.frame(23, minutes === 0 ? 'No fresh orange was ever there, so the answer is 0 minutes' : `The last fresh orange spoiled in minute ${minutes}, so return ${minutes}`);
  return minutes;
};

export default trace;
