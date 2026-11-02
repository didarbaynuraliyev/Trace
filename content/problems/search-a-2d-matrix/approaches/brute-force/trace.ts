import type { TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ matrix: number[][]; target: number }> = function* ({ matrix, target }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, {
    rowLabels: matrix.map((_, r) => `row ${r}`),
    colLabels: matrix[0].map((_, c) => `col ${c}`),
  });
  const vars = v.vars();
  let checks = 0;
  let frames = 0;
  let capped = false;
  const emit = (line: number, note: string, label?: string) => {
    if (frames >= LIMIT) {
      capped = true;
      return null;
    }
    frames++;
    return v.frame(line, note, label);
  };

  vars.set('target', target).set('checks', 0);
  const f0 = emit(3, `Scan every cell row by row (${rows * cols} cells total), ignoring both sorting guarantees.`);
  if (f0) yield f0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      checks++;
      const val = matrix[r][c];
      if (val === target) {
        grid.pointer('cell', r, c).keep(r, c, 'found');
        vars.set('r', r).set('c', c).set('value', val).set('checks', checks).mark('value', 'found');
        yield v.frame(6, `matrix[${r}][${c}] = ${target}: found after ${checks} cell read${checks === 1 ? '' : 's'}. Return true.`, 'aha');
        return true;
      }

      if (!capped) {
        const passed = val > target;
        grid.pointer('cell', r, c).mark(r, c, passed ? 'bad' : 'active').keep(r, c, passed ? 'bad' : 'done');
        vars.set('r', r).set('c', c).set('value', val).set('checks', checks);
        if (passed) vars.mark('checks', 'bad');
        const f = emit(
          5,
          passed
            ? `matrix[${r}][${c}] = ${val} > ${target}: every later cell is even larger, yet brute force keeps scanning.`
            : `matrix[${r}][${c}] = ${val} ≠ ${target}; move to the next cell.`,
        );
        if (f) yield f;
      }
    }
  }

  grid.pointer('cell', null);
  vars.set('checks', checks).mark('checks', 'bad');
  yield v.frame(10, `Checked all ${checks} cells without finding ${target}. Return false.`, 'aha');
  return false;
};

export default trace;
