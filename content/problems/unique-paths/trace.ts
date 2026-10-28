import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ m: number; n: number }> = function* ({ m, n }, v) {
  const rowLabels = Array.from({ length: m }, (_, r) => `r${r}`);
  const colLabels = Array.from({ length: n }, (_, c) => `c${c}`);
  const blank = Array.from({ length: m }, () => Array.from({ length: n }, () => ''));
  const grid = v.grid('paths  (routes from the start to each cell)', blank, { rowLabels, colLabels });
  const paths: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  grid.pointer('start', 0, 0).pointer('goal', m - 1, n - 1);
  yield v.frame(
    3,
    `paths[r][c] will count the routes from the start to (r, c). Fill it top to bottom, left to right, so both cells a route can come from are ready in time.`,
  );

  let budget = FRAME_BUDGET;
  let labelled = false;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (r === 0 || c === 0) {
        paths[r][c] = 1;
        grid.set(r, c, 1);
        if (budget > 0) {
          budget--;
          grid.mark(r, c, 'active');
          const note =
            r === 0 && c === 0
              ? 'The start itself: there is exactly one way to be here, by not moving at all.'
              : r === 0
                ? `(0, ${c}) is on row 0, which can only be entered from the left. The single route is straight right: 1.`
                : `(${r}, 0) is in column 0, which can only be entered from above. The single route is straight down: 1.`;
          yield v.frame(7, note);
        }
        continue;
      }
      const up = paths[r - 1][c];
      const left = paths[r][c - 1];
      const total = (up + left) | 0;
      paths[r][c] = total;
      grid.set(r, c, total);
      if (budget > 0) {
        budget--;
        grid.mark(r, c, 'active').mark(r - 1, c, 'compare').mark(r, c - 1, 'compare');
        const insight: boolean = !labelled && up + left >= 3;
        labelled ||= insight;
        yield v.frame(
          9,
          `The last move into (${r}, ${c}) is down from (${r - 1}, ${c}) or right from (${r}, ${c - 1}). Those route sets never overlap, so add them: ${up} + ${left} = ${total}.`,
          insight ? 'insight' : undefined,
        );
      }
    }
  }

  const answer = paths[m - 1][n - 1];
  grid.keep(m - 1, n - 1, 'found');
  yield v.frame(13, `The bottom-right cell has collected every route: ${answer}.`);
  return answer;
};

export default trace;
