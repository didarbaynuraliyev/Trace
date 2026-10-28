import type { TraceFn } from '@viz';

const trace: TraceFn<{ matrix: number[][]; target: number }> = function* ({ matrix, target }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, {
    rowLabels: matrix.map((_, r) => `row ${r}`),
    colLabels: matrix[0].map((_, c) => `col ${c}`),
  });
  const flat = v.array('read row by row  (index = row · cols + col)', matrix.flat());
  const vars = v.vars();
  let lo = 0;
  let hi = rows * cols - 1;
  let converted = false;
  const at = (k: number): [number, number] => [Math.floor(k / cols), k % cols];
  const mute = (from: number, to: number) => {
    for (let k = from; k <= to; k++) {
      flat.keep(k, 'muted');
      grid.keep(Math.floor(k / cols), k % cols, 'muted');
    }
  };
  const show = () => {
    flat.pointer('lo', lo < rows * cols ? lo : null).pointer('hi', hi >= 0 ? hi : null);
    if (lo <= hi) flat.range(lo, hi);
    else flat.range(null);
  };

  vars.set('target', target).set('rows', rows).set('cols', cols);
  yield v.frame(4, `Each row is sorted and starts above where the previous row ended, so reading row by row gives one sorted list of ${rows * cols} values.`);

  vars.set('lo', lo).set('hi', hi);
  show();
  yield v.frame(6, `Binary search that list: lo = 0 and hi = ${rows} · ${cols} − 1 = ${hi}. The list is only drawn to help; the code never builds it.`);

  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    vars.set('mid', mid).mark('mid', 'active');
    flat.pointer('mid', mid).mark(mid, 'active');
    yield v.frame(8, `${hi - lo + 1} candidate${hi === lo ? '' : 's'} left. Probe the middle index: mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid}.`);

    const [r, c] = at(mid);
    const value = matrix[r][c];
    vars.set('row', r).set('col', c).set('value', value).mark('value', 'active');
    grid.pointer('mid', r, c).mark(r, c, 'active');
    flat.mark(mid, 'active');
    yield v.frame(
      9,
      `Index ${mid} is row ${mid} / ${cols} = ${r}, column ${mid} % ${cols} = ${c}. That cell holds ${value}.`,
      converted ? undefined : 'insight',
    );
    converted = true;

    if (value === target) {
      grid.keep(r, c, 'found');
      flat.keep(mid, 'found');
      vars.mark('value', 'found');
      yield v.frame(11, `matrix[${r}][${c}] = ${target}. The target is in the matrix: return true.`, 'aha');
      return true;
    }

    grid.mark(r, c, 'compare');
    flat.mark(mid, 'compare');
    if (value < target) {
      yield v.frame(13, `${value} < ${target}, so the target can only come later in reading order, after row ${r}, column ${c}.`);
      mute(lo, mid);
      lo = mid + 1;
      vars.set('lo', lo).mark('lo', 'active');
      show();
      yield v.frame(14, `Drop index ${mid} and everything before it: lo = mid + 1 = ${lo}.`);
    } else {
      yield v.frame(13, `${value} > ${target}, so the target can only come earlier in reading order, before row ${r}, column ${c}.`);
      mute(mid, hi);
      hi = mid - 1;
      vars.set('hi', hi).mark('hi', 'active');
      show();
      yield v.frame(16, `Drop index ${mid} and everything after it: hi = mid − 1 = ${hi}.`);
    }
    flat.pointer('mid', null);
    grid.pointer('mid', null);
    vars.set('row', '–').set('col', '–').set('value', '–');
  }

  yield v.frame(19, `lo = ${lo} passed hi = ${hi}: no index is left, so ${target} is not in the matrix. Return false.`, 'aha');
  return false;
};

export default trace;
