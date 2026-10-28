import type { TraceFn } from '@viz';

const labels = ['0', '1', '2', '3', '4', '5', '6', '7', '8'];
const an = (d: string) => (d === '8' ? 'an 8' : `a ${d}`);
const boxOf = (r: number, c: number) => Math.floor(r / 3) * 3 + Math.floor(c / 3);

const trace: TraceFn<{ board: string[][] }> = function* ({ board }, v) {
  const grid = v.grid('board', board, { rowLabels: labels, colLabels: labels });
  const vars = v.vars();
  const rows = v.map('rows  (row → digits seen)');
  const cols = v.map('cols  (column → digits seen)');
  const boxes = v.map('boxes  (box → digits seen)');
  const rowSets: string[][] = [];
  const colSets: string[][] = [];
  const boxSets: string[][] = [];
  for (let i = 0; i < 9; i++) {
    rowSets.push([]);
    colSets.push([]);
    boxSets.push([]);
    rows.set(i, []);
    cols.set(i, []);
    boxes.set(i, []);
  }
  yield v.frame(6, '27 empty sets: one per row, one per column and one per 3×3 box. Boxes are numbered 0–8, left to right, top to bottom.');

  const earlier = (r: number, c: number, same: (rr: number, cc: number) => boolean) => {
    for (let rr = 0; rr <= r; rr++) {
      for (let cc = 0; cc < 9; cc++) {
        if (rr === r && cc >= c) return [r, c];
        if (board[rr][cc] === board[r][c] && same(rr, cc)) return [rr, cc];
      }
    }
    return [r, c];
  };

  let skipped = false;
  let shown = false;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const digit = board[r][c];
      if (digit === '.') {
        if (!skipped) {
          grid.pointer('cell', r, c).mark(r, c, 'muted');
          yield v.frame(15, 'An empty cell holds no digit, so there is nothing to check. Empty cells are skipped from here on.');
          skipped = true;
        }
        continue;
      }

      const box = boxOf(r, c);
      grid.pointer('cell', r, c).mark(r, c, 'active');
      vars.set('r', r).set('c', c).set('digit', digit).set('box', box).mark('box', 'active');
      rows.mark(r, 'compare');
      cols.mark(c, 'compare');
      boxes.mark(box, 'compare');

      const clash = rowSets[r].includes(digit)
        ? 'row'
        : colSets[c].includes(digit)
          ? 'column'
          : boxSets[box].includes(digit)
            ? 'box'
            : null;
      if (clash) {
        const [pr, pc] =
          clash === 'row'
            ? earlier(r, c, (rr) => rr === r)
            : clash === 'column'
              ? earlier(r, c, (_, cc) => cc === c)
              : earlier(r, c, (rr, cc) => boxOf(rr, cc) === box);
        grid.keep(r, c, 'bad').keep(pr, pc, 'bad');
        if (clash === 'row') rows.keep(r, 'bad');
        else if (clash === 'column') cols.keep(c, 'bad');
        else boxes.keep(box, 'bad');
        const note =
          clash === 'row'
            ? `Row ${r} already has ${an(digit)}, at (${pr}, ${pc}). A digit may appear only once per row.`
            : clash === 'column'
              ? `Row ${r} is fine, but column ${c} already has ${an(digit)}, at (${pr}, ${pc})`
              : `Row ${r} and column ${c} are fine, but box ${box} already has ${an(digit)}, at (${pr}, ${pc})`;
        yield v.frame(clash === 'row' ? 18 : clash === 'column' ? 19 : 20, note, 'aha');
        yield v.frame(21, 'One repeat is enough to break the rules, so return false');
        return false;
      }

      yield v.frame(
        18,
        `${digit} at (${r}, ${c}) belongs to row ${r}, column ${c} and box ${Math.floor(r / 3)}·3 + ${Math.floor(c / 3)} = ${box}. None of them has ${an(digit)} yet.`,
      );

      rowSets[r].push(digit);
      colSets[c].push(digit);
      boxSets[box].push(digit);
      rows.set(r, rowSets[r]).mark(r, 'active');
      cols.set(c, colSets[c]).mark(c, 'active');
      boxes.set(box, boxSets[box]).mark(box, 'active');
      grid.keep(r, c, 'done');
      const label = !shown && box !== 0 ? 'insight' : undefined;
      if (label) shown = true;
      yield v.frame(23, `Record ${digit} in the sets of row ${r}, column ${c} and box ${box}`, label);
    }
  }

  grid.pointer('cell', null);
  yield v.frame(28, 'Every filled cell was checked and no set ever saw a repeat, so the board is valid');
  return true;
};

export default trace;
