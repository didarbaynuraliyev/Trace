import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;

const trace: TraceFn<{ m: number; n: number }> = function* ({ m, n }, v) {
  const row = new Array<number>(n).fill(0);
  const view = v.grid('row  (row[c] = routes to column c of the board row being filled)', [row.map((): number | string => '')], {
    rowLabels: ['row'],
    colLabels: Array.from({ length: n }, (_, c) => `c${c}`),
  });
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  yield v.frame(
    3,
    `One array of n = ${n} cells stands in for the whole ${m} × ${n} board. It holds one board row at a time, and each row is computed from the one before it.`,
  );

  row.fill(1);
  for (let c = 0; c < n; c++) view.set(0, c, 1);
  vars.set('board row', 0);
  view.pointer('c', null);
  yield v.frame(4, 'Board row 0: every cell is reached only by walking straight right, so each holds 1.');

  let explained = false;
  for (let r = 1; r < m; r++) {
    vars.set('board row', r);
    if (live()) {
      view.pointer('c', 0).mark(0, 0, 'done');
      yield v.frame(
        5,
        r === 1
          ? 'Move down to board row 1. row[0] stays 1: column 0 is reached only by walking straight down. The other cells still hold row 0, the counts from above.'
          : `Board row ${r}. row[0] stays 1; every other cell still holds row ${r - 1}, the counts from above.`,
      );
    }
    for (let c = 1; c < n; c++) {
      const above = row[c];
      const left = row[c - 1];
      row[c] = (above + left) | 0;
      view.set(0, c, row[c]);
      if (!live()) continue;
      view.pointer('c', c).mark(0, c, 'active').mark(0, c - 1, 'compare');
      yield v.frame(
        7,
        explained
          ? `(${r}, ${c}): ${above} from above + ${left} from the left = ${row[c]}.`
          : `Before the update, row[${c}] = ${above} is still the count from above, (${r - 1}, ${c}). row[${c - 1}] = ${left} was already updated: it is the count to the left, (${r}, ${c - 1}). Their sum ${row[c]} overwrites the old value, which is never needed again.`,
      );
      explained = true;
    }
  }

  view.pointer('c', n - 1).mark(0, n - 1, 'found');
  yield v.frame(
    10,
    `${budget < 0 ? 'The animation skipped later rows, which repeat the same pattern. ' : ''}row[${n - 1}] is the bottom-right corner: ${row[n - 1]} routes. Only ${n} numbers were ever stored, instead of the ${m * n} of the full table.`,
  );
  return row[n - 1];
};

export default trace;
