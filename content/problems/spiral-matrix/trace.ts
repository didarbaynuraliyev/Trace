import type { TraceFn } from '@viz';

const indices = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const span = (a: number, b: number, one: string, many: string) => (a === b ? `${one} ${a}` : `${many} ${a}–${b}`);

const trace: TraceFn<{ matrix: number[][] }> = function* ({ matrix }, v) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const grid = v.grid('matrix', matrix, { rowLabels: indices(rows), colLabels: indices(cols) });
  const bounds = v.vars('boundaries of the unvisited rectangle');
  const out = v.array('order', []);
  const order: number[] = [];
  let top = 0;
  let bottom = rows - 1;
  let left = 0;
  let right = cols - 1;
  const show = () => bounds.set('top', top).set('bottom', bottom).set('left', left).set('right', right);
  show();
  yield v.frame(
    7,
    `The cells not yet visited always form a rectangle: ${span(top, bottom, 'row', 'rows')}, ${span(left, right, 'column', 'columns')}. Walk around its edge clockwise, then shrink it and repeat.`,
  );

  const visit = (r: number, c: number) => {
    order.push(matrix[r][c]);
    out.push(matrix[r][c]).mark(out.length - 1, 'found');
    grid.pointer('cell', r, c).mark(r, c, 'active').keep(r, c, 'done');
  };

  let lap = 0;
  while (top <= bottom && left <= right) {
    lap++;
    for (let c = left; c <= right; c++) {
      visit(top, c);
      yield v.frame(10, c === left ? `Lap ${lap}, top edge, walking right along row ${top}. Add ${matrix[top][c]}.` : `Add ${matrix[top][c]}`);
    }
    top++;
    show();
    bounds.mark('top', 'active');
    grid.pointer('cell', null);
    yield v.frame(12, `Row ${top - 1} is fully used, so the top boundary moves down to ${top}`);

    for (let r = top; r <= bottom; r++) {
      visit(r, right);
      yield v.frame(14, r === top ? `Right edge, walking down column ${right}. It starts at row ${top} because the corner was taken by the top edge. Add ${matrix[r][right]}.` : `Add ${matrix[r][right]}`);
    }
    right--;
    show();
    bounds.mark('right', 'active');
    grid.pointer('cell', null);
    yield v.frame(
      16,
      top <= bottom
        ? `Column ${right + 1} is used up, so the right boundary moves left to ${right}`
        : `No rows were left below the top edge, so the right edge was empty. Column ${right + 1} is done either way: right moves to ${right}.`,
    );

    if (top <= bottom) {
      for (let c = right; c >= left; c--) {
        visit(bottom, c);
        yield v.frame(19, c === right ? `Bottom edge, walking left along row ${bottom}. Add ${matrix[bottom][c]}.` : `Add ${matrix[bottom][c]}`);
      }
      bottom--;
      show();
      bounds.mark('bottom', 'active');
      grid.pointer('cell', null);
      yield v.frame(21, `Row ${bottom + 1} is used up, so the bottom boundary moves up to ${bottom}`);
    } else {
      bounds.mark('top', 'bad').mark('bottom', 'bad');
      yield v.frame(17, `top = ${top} > bottom = ${bottom}: no rows are left. Walking the bottom row now would visit the row that was just read as the top edge a second time, so skip it.`);
    }

    if (left <= right) {
      for (let r = bottom; r >= top; r--) {
        visit(r, left);
        yield v.frame(25, r === bottom ? `Left edge, walking up column ${left}. Add ${matrix[r][left]}.` : `Add ${matrix[r][left]}`);
      }
      left++;
      show();
      bounds.mark('left', 'active');
      grid.pointer('cell', null);
      const remaining = top <= bottom && left <= right;
      yield v.frame(
        27,
        remaining
          ? `Column ${left - 1} is used up, so left moves to ${left}. Lap ${lap} is done, and the unvisited cells form a smaller rectangle: ${span(top, bottom, 'row', 'rows')}, ${span(left, right, 'column', 'columns')}. Same problem, smaller size.`
          : `Column ${left - 1} is used up, so left moves to ${left}. The boundaries have crossed, so nothing is left.`,
        lap === 1 ? 'insight' : undefined,
      );
    } else {
      bounds.mark('left', 'bad').mark('right', 'bad');
      yield v.frame(23, `left = ${left} > right = ${right}: no columns are left. Walking up now would repeat the column that was just read going down, so skip it.`);
    }
  }

  grid.pointer('cell', null);
  yield v.frame(30, `The boundaries crossed, so every cell has been visited exactly once. The spiral has ${order.length} values.`);
  return order;
};

export default trace;
