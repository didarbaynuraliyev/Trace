import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, { rowLabels: indices(rows), colLabels: indices(cols) });
  const rowFlags = v.array('zeroRow  (✓ = row r had an original zero)', new Array<null>(rows).fill(null));
  const colFlags = v.array('zeroCol  (✓ = column c had an original zero)', new Array<null>(cols).fill(null));
  const vars = v.vars();
  const zeroRow = new Array<boolean>(rows).fill(false);
  const zeroCol = new Array<boolean>(cols).fill(false);
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  vars.set('extra booleans', rows + cols).mark('extra booleans', 'bad');
  yield v.frame(
    6,
    `Step 1 only records. One flag per row and one per column, ${rows} + ${cols} = ${rows + cols} extra booleans. Nothing is cleared yet, so a new zero can never be mistaken for an original one.`,
  );

  let zeros = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      vars.set('r', r).set('c', c);
      if (matrix[r][c] !== 0) {
        if (live()) {
          grid.pointer('cell', r, c).mark(r, c, 'active');
          yield v.frame(9, `${matrix[r][c]} is not 0: nothing to record`);
        }
        continue;
      }
      zeros++;
      const rowNew = !zeroRow[r];
      const colNew = !zeroCol[c];
      zeroRow[r] = true;
      zeroCol[c] = true;
      rowFlags.set(r, '✓').keep(r, 'found');
      colFlags.set(c, '✓').keep(c, 'found');
      grid.keep(r, c, 'bad');
      if (live()) {
        grid.pointer('cell', r, c).mark(r, c, 'active');
        rowFlags.mark(r, 'active');
        colFlags.mark(c, 'active');
        yield v.frame(
          11,
          zeros === 1
            ? `An original 0 at (${r}, ${c}). Set zeroRow[${r}] and zeroCol[${c}] to true: row ${r} and column ${c} must be cleared later. The matrix itself stays untouched.`
            : `An original 0 at (${r}, ${c}): zeroRow[${r}] = zeroCol[${c}] = true${!rowNew && !colNew ? ' (both were already set)' : !rowNew ? ` (row ${r} was already flagged)` : !colNew ? ` (column ${c} was already flagged)` : ''}`,
        );
      }
    }
  }

  grid.pointer('cell', null);
  if (live()) {
    yield v.frame(
      15,
      `The flags now hold everything the answer depends on. Step 2: a cell becomes 0 exactly when its row or its column is flagged.`,
    );
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      vars.set('r', r).set('c', c);
      const flagged = zeroRow[r] || zeroCol[c];
      const was = matrix[r][c];
      if (flagged) {
        matrix[r][c] = 0;
        grid.set(r, c, 0);
        if (was !== 0) grid.keep(r, c, 'done');
      }
      if (!live()) continue;
      grid.pointer('cell', r, c).mark(r, c, 'active');
      rowFlags.mark(r, 'compare');
      colFlags.mark(c, 'compare');
      if (flagged) {
        const reason =
          zeroRow[r] && zeroCol[c] ? `Row ${r} and column ${c} are both flagged` : zeroRow[r] ? `zeroRow[${r}] is true` : `zeroCol[${c}] is true`;
        yield v.frame(18, was === 0 ? `${reason}; the cell is already 0` : `${reason}, so ${was} becomes 0`);
      } else {
        yield v.frame(17, `Neither row ${r} nor column ${c} is flagged, so ${was} stays`);
      }
    }
  }

  grid.pointer('cell', null);
  vars.mark('extra booleans', 'bad');
  yield v.frame(
    22,
    `${budget < 0 ? 'The animation skipped the later steps, which repeat the same pattern. ' : ''}Done in two passes over the grid, writing each cell at most once. The only cost is ${rows + cols} extra booleans (5,000 at 3000 × 2000); the best approach keeps these same flags in row 0 and column 0 of the matrix instead.`,
  );
  return matrix;
};

export default trace;
