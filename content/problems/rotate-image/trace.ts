import type { TraceFn } from '@viz';

const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const n = matrix.length;
  const original = matrix.map((row) => [...row]);
  const labels = indices(n);
  const grid = v.grid('matrix', matrix, { rowLabels: labels, colLabels: labels });
  const reference = v.grid('original  (an untouched copy, only for comparison)', original, { rowLabels: labels, colLabels: labels });
  const vars = v.vars();
  vars.set('n', n).set('step', 'transpose');
  yield v.frame(
    3,
    `A clockwise turn sends (r, c) to (c, ${n - 1} − r). That move is two mirror images in a row: across the main diagonal, then each row left to right. Both can be done with swaps alone.`,
  );

  for (let i = 0; i < n; i++) grid.keep(i, i, 'muted');
  if (n > 1) {
    yield v.frame(4, 'Step 1, the transpose: (r, c) trades places with (c, r). The faded diagonal cells are their own mirror image, so they never move.');
  }

  let swaps = 0;
  for (let r = 0; r < n; r++) {
    for (let c = r + 1; c < n; c++) {
      const a = matrix[r][c];
      const b = matrix[c][r];
      grid.pointer('cell', r, c).mark(r, c, 'active').mark(c, r, 'compare');
      vars.set('r', r).set('c', c);
      yield v.frame(
        6,
        swaps === 0
          ? `(${r}, ${c}) and (${c}, ${r}) are mirror images across the diagonal, so they swap: ${a} ↔ ${b}. The inner loop starts at c = r + 1 so each pair is swapped once.`
          : `Mirror pair (${r}, ${c}) and (${c}, ${r}): swap ${a} ↔ ${b}`,
      );
      matrix[r][c] = b;
      matrix[c][r] = a;
      grid.set(r, c, b).set(c, r, a).keep(r, c, 'done').keep(c, r, 'done').mark(r, c, 'found').mark(c, r, 'found');
      yield v.frame(8, `${b} moves to (${r}, ${c}) and ${a} moves to (${c}, ${r})`);
      swaps++;
    }
  }

  grid.pointer('cell', null);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid.keep(r, c, null);
  vars.set('step', 'reverse rows');
  if (n > 1) {
    yield v.frame(11, 'The transpose is done: the picture is mirrored across its diagonal. Now step 2: reverse every row.');
  }

  let labelled = false;
  for (let r = 0; r < n; r++) {
    const row = matrix[r];
    for (let c = 0; c < n; c++) grid.mark(r, c, 'active');
    for (let i = 0; i < n; i++) reference.mark(i, r, 'compare');
    vars.set('row', r);
    const insight = !labelled;
    labelled = true;
    yield v.frame(
      11,
      insight
        ? `Row ${r} reads ${row.join(', ')}: exactly column ${r} of the original, from top to bottom. The turned picture wants that column from bottom to top, so the row only needs to be reversed.`
        : `Row ${r} holds original column ${r} top to bottom: reverse it`,
      insight ? 'insight' : undefined,
    );
    for (let left = 0, right = n - 1; left < right; left++, right--) {
      const a = row[left];
      const b = row[right];
      grid.pointer('left', r, left).pointer('right', r, right).mark(r, left, 'active').mark(r, right, 'compare');
      yield v.frame(13, `Swap the ends of the unreversed part: ${a} ↔ ${b}`);
      row[left] = b;
      row[right] = a;
      grid.set(r, left, b).set(r, right, a).mark(r, left, 'found').mark(r, right, 'found');
      yield v.frame(15, `${b} is in place at (${r}, ${left}) and ${a} at (${r}, ${right}). Move both indices one step inward.`);
    }
    grid.pointer('left', null).pointer('right', null);
    for (let c = 0; c < n; c++) grid.keep(r, c, 'found');
    for (let i = 0; i < n; i++) reference.mark(i, r, 'found');
    yield v.frame(
      12,
      n % 2 === 1 && n > 1
        ? `Row ${r} is ${row.join(', ')}: original column ${r} read bottom to top. The middle value was already in place.`
        : `Row ${r} is ${row.join(', ')}: original column ${r} read bottom to top`,
    );
  }

  vars.set('step', 'done');
  yield v.frame(18, 'Every row r now equals column r of the original read from the bottom: the picture is turned 90° clockwise, using swaps only.');
  return matrix;
};

export default trace;
