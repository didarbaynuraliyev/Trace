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
  const board = v.grid('elevation  (faded = still above the water at time t)', grid, { rowLabels: labels, colLabels: labels });
  const queue = v.queue('queue  (squares waiting to be visited)');
  const vars = v.vars();
  const visitedBefore = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const where = new Map<number, [number, number]>();
  grid.forEach((row, r) => row.forEach((e, c) => where.set(e, [r, c])));
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let searches = 0;
  let visits = 0;
  let repeats = 0;
  let explainedRepeat = false;
  let lastSize = 0;

  board.pointer('goal', n - 1, n - 1);
  vars.set('t', grid[0][0]).set('searches', 0).set('squares visited', 0).set('visited again', 0);
  yield v.frame(
    3,
    `You can't leave the start before time grid[0][0] = ${grid[0][0]}. From there, try one time after another: flood from the start through every square that is under water, and stop at the first time the flood reaches the goal.`,
  );

  for (let t = grid[0][0]; ; t++) {
    searches++;
    vars.set('t', t).set('searches', searches);
    if (budget > 0) {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) board.keep(r, c, grid[r][c] > t ? 'muted' : null);
      }
    }
    const seen = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
    const pending: [number, number][] = [[0, 0]];
    seen[0][0] = true;
    queue.push(at(0, 0));
    if (live()) {
      vars.mark('t', 'active').mark('searches', 'active');
      yield v.frame(
        4,
        searches === 1
          ? `t = ${t}: squares with elevation ≤ ${t} are under water. canReach floods from (0, 0) through them with a fresh seen grid.`
          : `t = ${t}: the square ${at(...(where.get(t) ?? [0, 0]))} goes under water too, but canReach starts over from (0, 0) with a fresh seen grid.`,
      );
    }

    let size = 0;
    let reached = false;
    while (pending.length > 0) {
      const [r, c] = pending.shift()!;
      queue.shift();
      size++;
      visits++;
      const again = visitedBefore[r][c];
      visitedBefore[r][c] = true;
      if (again) repeats++;
      vars.set('squares visited', visits).set('visited again', repeats);
      board.keep(r, c, again ? 'bad' : 'done');
      if (r === n - 1 && c === n - 1) {
        reached = true;
        if (live()) {
          board.mark(r, c, 'found').pointer('you', r, c);
          yield v.frame(20, `Visit ${at(r, c)} (elevation ${grid[r][c]}): it is the goal, so canReach(${t}) is true.`);
        }
        break;
      }
      const added: [number, number][] = [];
      for (const [dr, dc] of MOVES) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && !seen[nr][nc] && grid[nr][nc] <= t) {
          seen[nr][nc] = true;
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
          added.push([nr, nc]);
        }
      }
      if (!live()) continue;
      board.mark(r, c, 'active').pointer('you', r, c);
      for (const [a, b] of added) board.mark(a, b, 'compare');
      if (again) vars.mark('visited again', 'bad');
      let note =
        added.length > 0
          ? `Visit ${at(r, c)} (elevation ${grid[r][c]}) and queue its neighbours under water: ${added.map(([a, b]) => at(a, b)).join(', ')}.`
          : `Visit ${at(r, c)} (elevation ${grid[r][c]}). No new neighbour is under water.`;
      if (again && !explainedRepeat) {
        explainedRepeat = true;
        note += ' Red: the search for an earlier time already visited this square, and this one floods it again.';
      }
      yield v.frame(18, note);
    }
    board.pointer('you', null);

    if (reached) {
      while (queue.length > 0) queue.shift();
      board.mark(n - 1, n - 1, 'found');
      vars.mark('t', 'found').mark('squares visited', 'active').mark('visited again', 'bad');
      yield v.frame(
        5,
        `${budget < 0 ? 'The animation skipped some steps. ' : ''}The flood reaches the goal at t = ${t}, the first time that works, so return ${t}. That took ${searches} search${searches === 1 ? '' : 'es'} and ${visits} square visits, ${repeats} of them repeats. The heap reaches the goal in one pass; on a 500 × 500 grid with a high wall across it, this version makes more than 10¹⁰ visits.`,
      );
      return t;
    }
    if (live()) {
      vars.mark('searches', 'bad');
      yield v.frame(
        31,
        size === lastSize
          ? `The queue ran dry after the same ${size} square${size === 1 ? '' : 's'} as at t = ${t - 1}: the new square isn't connected to them, so this whole search was repeated work. Try the next time.`
          : `The queue ran dry after ${size} square${size === 1 ? '' : 's'} without reaching the goal: at t = ${t} the goal is cut off. Try the next time.`,
      );
    }
    lastSize = size;
  }
};

export default trace;
