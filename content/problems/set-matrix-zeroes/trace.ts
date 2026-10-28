import type { TraceFn } from '@viz';

const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, { rowLabels: indices(rows), colLabels: indices(cols) });
  const vars = v.vars();
  const original = new Set<string>();
  const key = (r: number, c: number) => `${r},${c}`;
  const clear = (r: number, c: number) => {
    matrix[r][c] = 0;
    grid.set(r, c, 0);
    if (!original.has(key(r, c))) grid.keep(r, c, 'done');
  };

  let firstRowHasZero = false;
  vars.set('firstRowHasZero', false);
  yield v.frame(
    22,
    'Step 1: find the original zeros without clearing anything yet. Their rows and columns are remembered inside the matrix: row 0 collects column marks, column 0 collects row marks.',
  );

  let labelled = false;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      grid.pointer('cell', r, c).mark(r, c, 'active');
      vars.set('r', r).set('c', c);
      if (matrix[r][c] !== 0) {
        yield v.frame(25, `${matrix[r][c]} is not 0: nothing to record`);
        continue;
      }
      original.add(key(r, c));
      grid.keep(r, c, 'bad');
      if (r === 0) {
        yield v.frame(28, `An original 0 in row 0. matrix[0][${c}] is this very cell, and a 0 there already means "clear column ${c}".`);
        firstRowHasZero = true;
        vars.set('firstRowHasZero', true).mark('firstRowHasZero', 'found');
        yield v.frame(
          30,
          `Row 0 also has to be cleared, but its mark would go in matrix[0][0], which already stands for column 0. So row 0 gets its own flag.`,
        );
        continue;
      }
      const overwritten = matrix[0][c];
      matrix[0][c] = 0;
      grid.set(0, c, 0).mark(0, c, 'found');
      if (!original.has(key(0, c))) grid.keep(0, c, 'compare');
      yield v.frame(
        28,
        c === 0
          ? `An original 0 at (${r}, 0). Write 0 into matrix[0][0]: it means "clear column 0".`
          : overwritten === 0
            ? `An original 0 at (${r}, ${c}). matrix[0][${c}] is already 0, so column ${c} is already marked.`
            : `An original 0 at (${r}, ${c}). Write 0 into matrix[0][${c}]: "clear column ${c}". The ${overwritten} there is lost, but column ${c} gets cleared anyway.`,
      );
      const before = matrix[r][0];
      matrix[r][0] = 0;
      grid.set(r, 0, 0).mark(r, 0, 'found');
      if (!original.has(key(r, 0))) grid.keep(r, 0, 'compare');
      const insight: boolean = !labelled;
      labelled = true;
      yield v.frame(
        32,
        c === 0
          ? `matrix[${r}][0] is this cell itself: as a row mark, its 0 means "clear row ${r}"`
          : insight
            ? `And matrix[${r}][0] = 0: "clear row ${r}". Two cells of the matrix now carry the whole message, so no extra arrays are needed. ${before === 0 ? 'It was already 0.' : `The ${before} there sits in row ${r}, which is cleared anyway.`}`
            : `matrix[${r}][0] = 0: "clear row ${r}"`,
        insight ? 'insight' : undefined,
      );
    }
  }

  grid.pointer('cell', null);
  yield v.frame(
    3,
    `The scan is over. A 0 in row 0 marks a column to clear, a 0 in column 0 marks a row. matrix[0][0] speaks for column 0, and firstRowHasZero = ${firstRowHasZero} for row 0.`,
  );

  for (let r = 1; r < rows; r++) {
    for (let c = 1; c < cols; c++) {
      grid.pointer('cell', r, c).mark(r, c, 'active').mark(r, 0, 'compare').mark(0, c, 'compare');
      vars.set('r', r).set('c', c);
      const rowMarked = matrix[r][0] === 0;
      const colMarked = matrix[0][c] === 0;
      if (rowMarked || colMarked) {
        const was = matrix[r][c];
        clear(r, c);
        const reason = rowMarked && colMarked ? `Row ${r} and column ${c} are both marked` : rowMarked ? `matrix[${r}][0] = 0 marks row ${r}` : `matrix[0][${c}] = 0 marks column ${c}`;
        yield v.frame(7, was === 0 ? `${reason}; the cell is already 0` : `${reason}, so ${was} becomes 0`);
      } else {
        yield v.frame(6, `Neither row ${r} nor column ${c} is marked, so ${matrix[r][c]} stays`);
      }
    }
  }
  grid.pointer('cell', null);

  if (matrix[0][0] === 0) {
    for (let r = 0; r < rows; r++) clear(r, 0);
    yield v.frame(13, 'matrix[0][0] = 0 says column 0 had an original zero, so clear all of column 0.');
  } else {
    grid.mark(0, 0, 'compare');
    yield v.frame(11, `matrix[0][0] = ${matrix[0][0]} is not 0, so column 0 had no zero and keeps its values`);
  }

  if (firstRowHasZero) {
    for (let c = 0; c < cols; c++) clear(0, c);
    vars.mark('firstRowHasZero', 'found');
    yield v.frame(17, 'firstRowHasZero is true, so clear row 0. This comes last because row 0 held the column marks that the steps before still had to read.');
  } else {
    vars.mark('firstRowHasZero', 'compare');
    yield v.frame(16, 'firstRowHasZero is false: row 0 had no original zero, so its remaining values stay');
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) if (matrix[r][c] === 0 && !original.has(key(r, c))) grid.keep(r, c, 'done');
  }
  yield v.frame(19, 'Every row and column with an original zero is now cleared, using one boolean of extra memory');
  return matrix;
};

export default trace;
