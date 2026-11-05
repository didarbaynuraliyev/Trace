import type { TraceFn } from '@viz';

const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const n = matrix.length;
  const labels = indices(n);
  const grid = v.grid('matrix', matrix, { rowLabels: labels, colLabels: labels });
  const copy = v.grid(
    'rotated  (a second n × n grid; empty = not written yet)',
    matrix.map((row) => row.map(() => null)),
    { rowLabels: labels, colLabels: labels },
  );
  const vars = v.vars();
  const rotated: number[][] = matrix.map((row) => row.map(() => 0));
  vars.set('n', n).set('extra ints', n * n).mark('extra ints', 'bad');
  yield v.frame(
    4,
    `Writing a value straight into its target cell would overwrite a value that hasn't moved yet. So allocate a second ${n} × ${n} grid and leave matrix untouched for now. That costs ${n * n} extra ints.`,
  );

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const value = matrix[r][c];
      const tr = c;
      const tc = n - 1 - r;
      rotated[tr][tc] = value;
      grid.pointer('cell', r, c).mark(r, c, 'active').keep(r, c, 'done');
      copy.pointer('target', tr, tc).set(tr, tc, value).mark(tr, tc, 'found');
      vars.set('r', r).set('c', c);
      let note: string;
      if (r === 0 && c === 0) {
        note = `${value} at (0, 0) goes to rotated[0][${tc}]: its column, 0, becomes its row, and its row, 0, becomes column n − 1 − 0 = ${tc}. matrix itself is only read, so nothing gets overwritten too early.`;
      } else if (r === 0 && c === n - 1) {
        note = `${value} at (0, ${c}) → rotated[${tr}][${tc}]. The whole top row of the picture is now the right column of rotated.`;
      } else if (c === 0) {
        note = `Row ${r} fills column ${tc} of rotated, from top to bottom. ${value} → rotated[${tr}][${tc}].`;
      } else {
        note = `${value} at (${r}, ${c}) → rotated[${tr}][${tc}]`;
      }
      yield v.frame(7, note);
    }
  }

  grid.pointer('cell', null);
  copy.pointer('target', null);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid.keep(r, c, null);
  yield v.frame(10, 'rotated holds the turned picture, but the judge reads matrix, so copy it back one row at a time.');

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      matrix[r][c] = rotated[r][c];
      grid.set(r, c, rotated[r][c]).keep(r, c, 'found');
      copy.mark(r, c, 'compare');
    }
    vars.set('r', r);
    yield v.frame(11, `System.arraycopy copies row ${r} of rotated into matrix: ${rotated[r].join(', ')}`);
  }

  vars.mark('extra ints', 'bad');
  yield v.frame(
    13,
    `matrix is turned 90° clockwise. It took ${n * n} extra ints for rotated, the second grid the problem rules out. Transposing and then reversing each row makes the same turn with one temp variable.`,
  );
  return matrix;
};

export default trace;
