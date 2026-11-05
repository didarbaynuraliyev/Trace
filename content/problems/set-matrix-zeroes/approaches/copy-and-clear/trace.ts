import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, { rowLabels: indices(rows), colLabels: indices(cols) });
  const original = matrix.map((row) => [...row]);
  const copy = v.grid('original  (a full copy: rows × cols extra ints)', original, {
    rowLabels: indices(rows),
    colLabels: indices(cols),
  });
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let writes = 0;
  let wasted = 0;
  let zeros = 0;
  vars.set('extra ints', rows * cols).set('writes', writes).set('wasted writes', wasted).mark('extra ints', 'bad');
  yield v.frame(
    7,
    `Clearing while scanning would make new zeros look like original ones, and a cell can hold any int, so no spare value can mean "cleared". This version copies the whole grid first, ${rows * cols} extra ints, and reads the zeros from the copy.`,
  );

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      vars.set('r', r).set('c', c);
      if (original[r][c] !== 0) {
        if (live()) {
          copy.pointer('cell', r, c).mark(r, c, 'active');
          yield v.frame(11, `original[${r}][${c}] = ${original[r][c]}: not an original zero, nothing to clear`);
        }
        continue;
      }
      zeros++;
      copy.keep(r, c, 'bad');
      grid.keep(r, c, 'bad');
      if (live()) {
        copy.pointer('cell', r, c).mark(r, c, 'active');
        yield v.frame(
          11,
          zeros === 1
            ? `original[${r}][${c}] is 0. The copy never changes, so this is surely an original zero: clear all of row ${r} and column ${c} in matrix, right now.`
            : `original[${r}][${c}] is 0: clear row ${r} and column ${c} again from scratch, whatever is already cleared.`,
        );
      }

      const rowCells: number[] = [];
      const rowRepeats: number[] = [];
      for (let k = 0; k < cols; k++) {
        if (matrix[r][k] === 0) rowRepeats.push(k);
        else rowCells.push(k);
        matrix[r][k] = 0;
        grid.set(r, k, 0);
        if (original[r][k] !== 0) grid.keep(r, k, 'done');
        writes++;
      }
      wasted += rowRepeats.length;
      vars.set('writes', writes).set('wasted writes', wasted);
      if (live()) {
        for (const k of rowCells) grid.mark(r, k, 'found');
        for (const k of rowRepeats) grid.mark(r, k, 'bad');
        vars.mark('writes', 'active');
        if (rowRepeats.length > 0) vars.mark('wasted writes', 'bad');
        yield v.frame(
          15,
          `Write 0 across row ${r}: ${plural(cols, 'write')}${rowRepeats.length > 0 ? `, ${rowRepeats.length} of them (red) on cells that were already 0` : ''}.`,
        );
      }

      const colCells: number[] = [];
      const colRepeats: number[] = [];
      for (let k = 0; k < rows; k++) {
        if (matrix[k][c] === 0) colRepeats.push(k);
        else colCells.push(k);
        matrix[k][c] = 0;
        grid.set(k, c, 0);
        if (original[k][c] !== 0) grid.keep(k, c, 'done');
        writes++;
      }
      wasted += colRepeats.length;
      vars.set('writes', writes).set('wasted writes', wasted);
      if (live()) {
        for (const k of colCells) grid.mark(k, c, 'found');
        for (const k of colRepeats) grid.mark(k, c, 'bad');
        vars.mark('writes', 'active');
        if (colRepeats.length > 0) vars.mark('wasted writes', 'bad');
        yield v.frame(
          18,
          `Write 0 down column ${c}: ${plural(rows, 'write')}${colRepeats.length > 0 ? `, ${colRepeats.length} of them (red) on cells that were already 0` : ''}. Every zero pays rows + cols = ${rows + cols} writes, no matter how much is already cleared.`,
        );
      }
    }
  }

  copy.pointer('cell', null);
  vars.mark('writes', 'active').mark('wasted writes', 'bad').mark('extra ints', 'bad');
  yield v.frame(
    22,
    `${budget < 0 ? 'The animation skipped the later steps, which repeat the same pattern. ' : ''}Done: ${plural(zeros, 'original zero')} cost ${writes} writes on a ${rows} × ${cols} grid, ${wasted} of them wasted, plus ${rows * cols} extra ints for the copy. On the 2400 × 2400 stress grid about 1.4·10⁶ zeros pay 4,800 writes each, about 7·10⁹ in all, where recording the zero rows and columns first needs just two passes over the grid.`,
  );
  return matrix;
};

export default trace;
