import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const MOVES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const at = (r: number, c: number) => `(${r}, ${c})`;

const trace: TraceFn<{ grid: number[][] }> = function* ({ grid }, v) {
  const n = grid.length;
  const labels = Array.from({ length: n }, (_, i) => String(i));
  const board = v.grid('elevation  (faded = still above the water at time mid)', grid, { rowLabels: labels, colLabels: labels });
  const queue = v.queue('queue  (squares waiting to be visited)');
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let searches = 0;
  let visits = 0;

  let lo = grid[0][0];
  let hi = n * n - 1;
  board.pointer('goal', n - 1, n - 1);
  vars.set('lo', lo).set('hi', hi).set('mid', '-').set('searches', 0).set('squares visited', 0);
  yield v.frame(
    5,
    lo < hi
      ? `The answer is at least lo = grid[0][0] = ${lo}, and by hi = n² − 1 = ${hi} every square is under water. If the goal can be reached at time t, it can at any later time too, so binary search for the first time that works.`
      : `lo = grid[0][0] = ${lo} and hi = n² − 1 = ${hi} already meet, so there is nothing to search.`,
  );

  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    searches++;
    vars.set('mid', mid).set('searches', searches);
    if (budget > 0) {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) board.keep(r, c, grid[r][c] > mid ? 'muted' : null);
      }
    }
    if (live()) {
      vars.mark('mid', 'active');
      yield v.frame(
        7,
        `lo = ${lo}, hi = ${hi}, so try mid = ${mid}: flood from (0, 0) through the squares with elevation ≤ ${mid}${searches > 1 ? ', with a fresh seen grid' : ''}.`,
      );
    }

    const seen = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
    const pending: [number, number][] = [[0, 0]];
    seen[0][0] = true;
    queue.push(at(0, 0));
    let size = 0;
    let reached = false;
    while (pending.length > 0) {
      const [r, c] = pending.shift()!;
      queue.shift();
      size++;
      visits++;
      vars.set('squares visited', visits);
      board.keep(r, c, 'done');
      if (r === n - 1 && c === n - 1) {
        reached = true;
        if (live()) {
          board.mark(r, c, 'found').pointer('you', r, c);
          yield v.frame(27, `Visit ${at(r, c)} (elevation ${grid[r][c]}): it is the goal, so canReach(${mid}) is true.`);
        }
        break;
      }
      const added: [number, number][] = [];
      for (const [dr, dc] of MOVES) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && !seen[nr][nc] && grid[nr][nc] <= mid) {
          seen[nr][nc] = true;
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
          added.push([nr, nc]);
        }
      }
      if (!live()) continue;
      board.mark(r, c, 'active').pointer('you', r, c);
      for (const [a, b] of added) board.mark(a, b, 'compare');
      yield v.frame(
        25,
        added.length > 0
          ? `Visit ${at(r, c)} (elevation ${grid[r][c]}) and queue its neighbours under water: ${added.map(([a, b]) => at(a, b)).join(', ')}.`
          : `Visit ${at(r, c)} (elevation ${grid[r][c]}). No new neighbour is under water.`,
      );
    }
    board.pointer('you', null);
    while (queue.length > 0) queue.shift();

    if (reached) {
      hi = mid;
      vars.set('hi', hi);
      if (live()) {
        vars.mark('hi', 'active');
        yield v.frame(9, `The goal is reachable at ${mid}, so the answer is at most ${mid}: hi = ${mid}.`);
      }
    } else {
      lo = mid + 1;
      vars.set('lo', lo);
      if (live()) {
        vars.mark('lo', 'active');
        yield v.frame(
          11,
          `The queue ran dry after ${size} square${size === 1 ? '' : 's'} without reaching the goal, so ${mid} is too early: lo = ${mid} + 1 = ${lo}.`,
        );
      }
    }
  }

  if (budget > 0) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) board.keep(r, c, grid[r][c] > lo ? 'muted' : null);
    }
  }
  board.mark(n - 1, n - 1, 'found');
  vars.set('mid', '-').mark('lo', 'found').mark('searches', 'active');
  const floods = Math.ceil(Math.log2(250000));
  yield v.frame(
    14,
    `${budget < 0 ? 'The animation skipped some steps. ' : ''}lo = hi = ${lo}: the earliest time the goal can be reached. That took ${searches} search${searches === 1 ? '' : 'es'} and ${visits} square visits. On a 500 × 500 grid it is about ${floods} floods of up to 250,000 squares each, where the heap makes one pass and stops as soon as it pops the goal.`,
  );
  return lo;
};

export default trace;
