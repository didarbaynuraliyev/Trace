import type { TraceFn } from '@viz';

const trace: TraceFn<{ matrix: number[][]; target: number }> = function* ({ matrix, target }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, {
    rowLabels: matrix.map((_, r) => `row ${r}`),
    colLabels: matrix[0].map((_, c) => `col ${c}`),
  });
  const vars = v.vars();

  let top = 0;
  let bot = rows - 1;
  let row = -1;

  const muteRow = (r: number) => {
    for (let c = 0; c < cols; c++) grid.keep(r, c, 'muted');
  };

  vars.set('target', target).set('top', top).set('bot', bot).set('row', '–');
  yield v.frame(5, `Pass 1: binary search rows [0..${bot}] to find the single row whose range [first..last] can contain ${target}.`);

  while (top <= bot) {
    const midRow = top + Math.floor((bot - top) / 2);
    const first = matrix[midRow][0];
    const last = matrix[midRow][cols - 1];
    grid.pointer('row', midRow, 0).mark(midRow, 0, 'compare').mark(midRow, cols - 1, 'compare');
    vars.set('top', top).set('bot', bot).set('midRow', midRow);
    yield v.frame(8, `Probe row ${midRow}, whose values span [${first}..${last}].`);

    if (target < first) {
      for (let r = midRow; r <= bot; r++) muteRow(r);
      bot = midRow - 1;
      vars.set('bot', bot).mark('bot', 'active');
      yield v.frame(10, `${target} < ${first} (start of row ${midRow}): discard rows ${midRow}..${rows - 1}; bot = ${bot}.`);
    } else if (target > last) {
      for (let r = top; r <= midRow; r++) muteRow(r);
      top = midRow + 1;
      vars.set('top', top).mark('top', 'active');
      yield v.frame(12, `${target} > ${last} (end of row ${midRow}): discard rows 0..${midRow}; top = ${top}.`);
    } else {
      for (let r = 0; r < rows; r++) {
        if (r !== midRow) muteRow(r);
      }
      row = midRow;
      vars.set('row', row).mark('row', 'found');
      yield v.frame(14, `${first} ≤ ${target} ≤ ${last}: if ${target} exists anywhere, it must sit in row ${row}.`);
      break;
    }
  }

  if (row === -1) {
    grid.pointer('row', null);
    yield v.frame(19, `No row's [first..last] interval contains ${target} — return false without searching any column.`, 'aha');
    return false;
  }

  let lo = 0;
  let hi = cols - 1;
  vars.set('lo', lo).set('hi', hi);
  yield v.frame(21, `Pass 2: binary search columns [0..${hi}] inside row ${row}.`);

  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    const val = matrix[row][mid];
    grid.pointer('row', row, mid).mark(row, mid, 'active');
    vars.set('lo', lo).set('hi', hi).set('mid', mid).set('value', val).mark('mid', 'active');
    yield v.frame(23, `Probe row ${row}, column ${mid}: matrix[${row}][${mid}] = ${val}.`);

    if (val === target) {
      grid.keep(row, mid, 'found');
      vars.mark('value', 'found');
      yield v.frame(25, `matrix[${row}][${mid}] = ${target}: found in the second binary search. Return true.`, 'aha');
      return true;
    }

    if (val < target) {
      for (let c = lo; c <= mid; c++) grid.keep(row, c, 'muted');
      lo = mid + 1;
      vars.set('lo', lo).mark('lo', 'active');
      yield v.frame(28, `${val} < ${target}: move lo = ${lo} in row ${row}.`);
    } else {
      for (let c = mid; c <= hi; c++) grid.keep(row, c, 'muted');
      hi = mid - 1;
      vars.set('hi', hi).mark('hi', 'active');
      yield v.frame(30, `${val} > ${target}: move hi = ${hi} in row ${row}.`);
    }
  }

  grid.pointer('row', null);
  yield v.frame(33, `${target} falls inside row ${row}'s endpoints, but no column holds it. Return false.`, 'aha');
  return false;
};

export default trace;
