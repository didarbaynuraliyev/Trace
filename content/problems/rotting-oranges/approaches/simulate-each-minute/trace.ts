import type { Frame, TraceFn, Viz } from '@viz';

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const LIMIT = 1500;
const at = (r: number, c: number) => `(${r},${c})`;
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
  const board = v.grid('crate  (0 empty, 1 fresh, 2 rotten, 3 spoiled this minute)', grid, {
    rowLabels: indices(rows),
    colLabels: indices(cols),
  });
  const vars = v.vars();
  const neighbours = (r: number, c: number, value: number) =>
    DIRECTIONS.map(([dr, dc]) => [r + dr, c + dc]).filter(
      ([nr, nc]) => nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === value,
    );
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 0) board.keep(r, c, 'muted');
      if (grid[r][c] === 2) board.keep(r, c, 'bad');
    }
  }
  let minutes = 0;
  let checked = 0;
  vars.set('minutes', 0).set('cells checked', 0);
  yield v.frame(
    5,
    'No queue this time. Every minute, rescan the whole crate and spoil each fresh orange that touches a rotten one.',
  );

  let explainedMarker = false;
  let explainedWait = false;
  for (;;) {
    let changed = false;
    board.pointer('scan', null);
    vars.set('changed', false).mark('changed', 'active');
    yield v.frame(
      7,
      minutes === 0
        ? `Minute 1: scan all ${rows * cols} cells, row by row.`
        : `Minute ${minutes + 1}: scan all ${rows * cols} cells again from the top-left, including every cell that was already settled.`,
    );

    const spoiled: number[][] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        checked++;
        if (grid[r][c] !== 1) continue;
        const rotten = neighbours(r, c, 2);
        if (rotten.length > 0) {
          grid[r][c] = 3;
          changed = true;
          spoiled.push([r, c]);
          board.pointer('scan', r, c).set(r, c, 3).keep(r, c, 'bad').mark(r, c, 'active');
          for (const [nr, nc] of rotten) board.mark(nr, nc, 'compare');
          vars.set('changed', true).set('cells checked', checked).mark('cells checked', 'active');
          yield v.frame(
            11,
            explainedMarker
              ? `${at(r, c)} touches the rotten ${at(rotten[0][0], rotten[0][1])}, so it becomes 3.`
              : `${at(r, c)} touches the rotten ${at(rotten[0][0], rotten[0][1])}, so it spoils. Write 3, not 2: an orange spoiled this minute must not spread until the next one.`,
          );
          explainedMarker = true;
          continue;
        }
        const fresh = neighbours(r, c, 3);
        if (fresh.length > 0) {
          board.pointer('scan', r, c).mark(r, c, 'active');
          for (const [nr, nc] of fresh) board.mark(nr, nc, 'compare');
          vars.set('cells checked', checked).mark('cells checked', 'active');
          yield v.frame(
            10,
            explainedWait
              ? `${at(r, c)} only touches oranges spoiled this minute (3), so it stays fresh until the next scan.`
              : `${at(r, c)} touches ${at(fresh[0][0], fresh[0][1])}, but that one only spoiled a moment ago (3). Counting it would let the rot travel two steps in one minute, so ${at(r, c)} stays fresh for now.`,
          );
          explainedWait = true;
        }
      }
    }
    board.pointer('scan', null);
    vars.set('cells checked', checked);

    if (!changed) {
      vars.mark('changed', 'bad').mark('cells checked', 'active');
      yield v.frame(
        17,
        minutes === 0
          ? `A full scan of ${rows * cols} cells spoiled nothing, so the rot can't spread at all. Stop.`
          : `A full scan of ${rows * cols} cells spoiled nothing, so the rot has stopped. That last scan was pure overhead: it only proved there is nothing left to do.`,
      );
      break;
    }

    for (const [r, c] of spoiled) {
      grid[r][c] = 2;
      board.set(r, c, 2).mark(r, c, 'compare');
    }
    minutes++;
    vars.set('minutes', minutes).mark('minutes', 'active').mark('cells checked', 'active');
    yield v.frame(
      26,
      `A second pass turns the ${spoiled.length === 1 ? 'orange' : `${spoiled.length} oranges`} spoiled this minute from 3 into 2, so ${spoiled.length === 1 ? 'it spreads' : 'they spread'} next minute. Minute ${minutes} is done, after ${checked} cell checks in total.`,
    );
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) {
        for (let rr = 0; rr < rows; rr++) {
          for (let cc = 0; cc < cols; cc++) if (grid[rr][cc] === 1) board.mark(rr, cc, 'bad');
        }
        board.pointer('scan', r, c);
        yield v.frame(
          31,
          `${at(r, c)} is still fresh, and the last scan changed nothing, so it can never spoil. Return -1.`,
        );
        return -1;
      }
    }
  }
  vars.mark('minutes', 'found');
  yield v.frame(
    35,
    minutes === 0
      ? 'No fresh orange is left, so the answer is 0 minutes.'
      : `No fresh orange is left after ${minutes} minutes. The queue-based BFS gets the same answer while touching each orange only once; this version checked ${checked} cells.`,
  );
  return minutes;
}

const trace: TraceFn<{ grid: number[][] }> = (input, v) => capped(run(input, v));

export default trace;
