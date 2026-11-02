import type { TraceFn } from '@viz';

const trace: TraceFn<{ matrix: number[][]; target: number }> = function* ({ matrix, target }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, {
    rowLabels: matrix.map((_, r) => `row ${r}`),
    colLabels: matrix[0].map((_, c) => `col ${c}`),
  });
  const vars = v.vars();

  let r = 0;
  let c = cols - 1;
  let steps = 0;

  vars.set('target', target).set('r', r).set('c', c).set('steps', 0);
  grid.pointer('pos', r, c).mark(r, c, 'active');
  yield v.frame(
    4,
    `Start at top-right cell (${r}, ${c}): everything left in row ${r} is smaller and everything below in column ${c} is larger.`,
  );

  while (r < rows && c >= 0) {
    steps++;
    const value = matrix[r][c];
    grid.pointer('pos', r, c).mark(r, c, 'active');
    vars.set('r', r).set('c', c).set('value', value).set('steps', steps).mark('value', 'active');

    if (value === target) {
      grid.keep(r, c, 'found');
      vars.mark('value', 'found');
      yield v.frame(8, `matrix[${r}][${c}] = ${target}: found in ${steps} step${steps === 1 ? '' : 's'}. Return true.`, 'aha');
      return true;
    }

    if (value < target) {
      for (let k = 0; k <= c; k++) grid.keep(r, k, 'muted');
      const oldR = r;
      r++;
      vars.set('r', r).mark('r', 'active');
      yield v.frame(
        11,
        `matrix[${oldR}][${c}] = ${value} < ${target}: row ${oldR}'s largest remaining value is too small, so eliminate row ${oldR} and step down to r = ${r}.`,
      );
    } else {
      for (let k = r; k < rows; k++) grid.keep(k, c, 'muted');
      const oldC = c;
      c--;
      vars.set('c', c).mark('c', 'active');
      yield v.frame(
        13,
        `matrix[${r}][${oldC}] = ${value} > ${target}: column ${oldC}'s smallest remaining value is too big, so eliminate column ${oldC} and step left to c = ${c}.`,
      );
    }
  }

  grid.pointer('pos', null);
  yield v.frame(
    16,
    `Stepped off the grid (r = ${r}, c = ${c}) after ${steps} comparisons — ${target} is not in the matrix. Return false.`,
    'aha',
  );
  return false;
};

export default trace;
