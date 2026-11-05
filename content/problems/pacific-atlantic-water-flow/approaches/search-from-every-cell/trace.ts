import type { TraceFn } from '@viz';

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const FRAME_BUDGET = 1500;
const at = (r: number, c: number) => `(${r},${c})`;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const list = (cells: number[][]) => cells.map(([r, c]) => at(r, c)).join(', ');

const trace: TraceFn<{ heights: number[][] }> = function* ({ heights }, v) {
  const rows = heights.length;
  const cols = heights[0].length;
  const board = v.grid('heights  (red = visited again by a later search)', heights, {
    rowLabels: indices(rows),
    colLabels: indices(cols),
  });
  const queue = v.queue('queue  (this search only)');
  const vars = v.vars();
  const result = v.array('both oceans  [r, c]', []);
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let visits = 0;
  let repeats = 0;
  vars.set('pacific', false).set('atlantic', false).set('cells visited', 0).set('visited again', 0);
  yield v.frame(
    5,
    'Ask every cell separately: follow its rain downhill and see whether it reaches both the Pacific (top or left edge) and the Atlantic (bottom or right edge).',
  );

  const visitedBefore = new Set<number>();
  const both: number[][] = [];
  let searches = 0;
  let explainedRepeat = false;
  for (let sr = 0; sr < rows; sr++) {
    for (let sc = 0; sc < cols; sc++) {
      searches++;
      const seen = heights.map((row) => row.map(() => false));
      let pacific = false;
      let atlantic = false;
      const pending: [number, number][] = [[sr, sc]];
      const visited: [number, number][] = [];
      seen[sr][sc] = true;
      queue.push(at(sr, sc));
      vars.set('pacific', false).set('atlantic', false);
      board.pointer('start', sr, sc);
      if (live()) {
        board.mark(sr, sc, 'active');
        yield v.frame(
          24,
          searches === 1
            ? `Start at ${at(sr, sc)} with a fresh seen grid. Rain moves to a neighbour that is not higher, so the search only steps downhill or level.`
            : `New search from ${at(sr, sc)}, height ${heights[sr][sc]}, with a fresh seen grid: none of the earlier searches' results are reused.`,
        );
      }

      let againHere = 0;
      let reachedBoth = false;
      while (pending.length > 0) {
        const [r, c] = pending.shift()!;
        queue.shift();
        visits++;
        visited.push([r, c]);
        const again = visitedBefore.has(r * cols + c);
        if (again) {
          repeats++;
          againHere++;
        }
        const nowPacific = !pacific && (r === 0 || c === 0);
        const nowAtlantic = !atlantic && (r === rows - 1 || c === cols - 1);
        pacific ||= r === 0 || c === 0;
        atlantic ||= r === rows - 1 || c === cols - 1;
        board.pointer('cell', r, c).keep(r, c, again ? 'bad' : 'done');
        vars.set('pacific', pacific).set('atlantic', atlantic).set('cells visited', visits).set('visited again', repeats);
        const shown = live();
        if (shown) {
          board.mark(r, c, 'active');
          vars.mark('cells visited', 'active');
          if (again) vars.mark('visited again', 'bad');
          if (nowPacific) vars.mark('pacific', 'found');
          if (nowAtlantic) vars.mark('atlantic', 'found');
        }
        const touched =
          nowPacific && nowAtlantic
            ? ' It touches both oceans.'
            : nowPacific
              ? ' It is on the top or left edge, so the Pacific is reached.'
              : nowAtlantic
                ? ' It is on the bottom or right edge, so the Atlantic is reached.'
                : '';
        if (pacific && atlantic) {
          reachedBoth = true;
          if (shown) {
            yield v.frame(
              32,
              nowPacific && nowAtlantic
                ? `Take ${at(r, c)}. It touches both oceans at once, so this search stops right away.`
                : `Take ${at(r, c)}.${touched} Rain from ${at(sr, sc)} reaches both oceans, so stop this search after ${visited.length} cell${visited.length === 1 ? '' : 's'}.`,
            );
          }
          break;
        }

        const added: number[][] = [];
        for (const [dr, dc] of DIRECTIONS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || seen[nr][nc] || heights[nr][nc] > heights[r][c]) continue;
          seen[nr][nc] = true;
          pending.push([nr, nc]);
          queue.push(at(nr, nc));
          added.push([nr, nc]);
        }
        if (!shown) continue;
        for (const [a, b] of added) board.mark(a, b, 'compare');
        let note =
          added.length > 0
            ? `Take ${at(r, c)}, height ${heights[r][c]}.${touched} Its rain can run on to ${list(added)}, which ${added.length === 1 ? 'is' : 'are'} not higher.`
            : `Take ${at(r, c)}, height ${heights[r][c]}.${touched} No new neighbour is at most ${heights[r][c]}, so the rain goes no further from here.`;
        if (again && !explainedRepeat) {
          explainedRepeat = true;
          note += ` Red: an earlier search already walked through ${at(r, c)}, and this one does it again.`;
        }
        yield v.frame(added.length > 0 ? 39 : 37, note);
      }

      board.pointer('cell', null);
      if (reachedBoth) {
        both.push([sr, sc]);
        result.push(`[${sr},${sc}]`);
        if (live()) {
          result.mark(both.length - 1, 'found');
          board.mark(sr, sc, 'found');
          yield v.frame(
            9,
            `${at(sr, sc)} is an answer. That search visited ${visited.length} cell${visited.length === 1 ? '' : 's'}${againHere > 0 ? `, ${againHere} of them (red) already visited by earlier searches` : ''}.`,
          );
        }
      } else if (live()) {
        board.mark(sr, sc, 'bad');
        yield v.frame(
          43,
          `The queue is empty: rain from ${at(sr, sc)} never reaches the ${pacific ? 'Atlantic' : atlantic ? 'Pacific' : 'Pacific or the Atlantic'}. Not an answer, after ${visited.length} visited cell${visited.length === 1 ? '' : 's'}.`,
        );
      }
      for (const [a, b] of visited) {
        visitedBefore.add(a * cols + b);
        board.keep(a, b, null);
      }
      while (queue.length > 0) queue.shift();
      board.pointer('start', null);
    }
  }

  vars.mark('cells visited', 'active').mark('visited again', 'bad');
  yield v.frame(
    13,
    `${budget < 0 ? 'The animation skipped the later searches, which repeat the same pattern. ' : ''}${both.length} cell${both.length === 1 ? '' : 's'} reach both oceans, after ${visits} cell visits on a ${rows} × ${cols} grid. The two reverse searches visit each cell at most once per ocean; on a 300 × 300 slope this version needs about 2·10⁹ visits.`,
  );
  return both;
};

export default trace;
