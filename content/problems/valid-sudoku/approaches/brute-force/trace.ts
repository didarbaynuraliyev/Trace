import type { TraceFn } from '@viz';

const labels = ['0', '1', '2', '3', '4', '5', '6', '7', '8'];
const an = (d: string) => (d === '8' ? 'an 8' : `a ${d}`);

const trace: TraceFn<{ board: string[][] }> = function* ({ board }, v) {
  const grid = v.grid('board', board, { rowLabels: labels, colLabels: labels });
  const vars = v.vars();
  let checks = 0;
  let filled = 0;
  vars.set('checks', checks);
  yield v.frame(3, 'No memory at all: for every filled cell, scan its whole row, its whole column and its whole box for the same digit.');

  const rowSeen = new Set<number>();
  const colSeen = new Set<number>();
  const boxSeen = new Set<number>();
  let rescanned = false;
  let skipped = false;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const digit = board[r][c];
      if (digit === '.') {
        if (!skipped) {
          grid.pointer('cell', r, c).mark(r, c, 'muted');
          yield v.frame(7, 'An empty cell has no digit to look for, so it is skipped. Empty cells are skipped from here on.');
          skipped = true;
        }
        continue;
      }
      filled++;
      const firstCell = filled === 1;
      const before = checks;
      grid.pointer('cell', r, c);
      vars.set('r', r).set('c', c).set('digit', digit);

      const scan = function* (
        cells: [number, number][],
        line: number,
        group: string,
      ): Generator<ReturnType<typeof v.frame>, boolean, void> {
        for (const [i, j] of cells) {
          checks++;
          if (board[i][j] === digit) {
            grid.keep(r, c, 'bad').keep(i, j, 'bad');
            vars.set('checks', checks).mark('checks', 'active');
            yield v.frame(line, `${group} already has ${an(digit)}, at (${i}, ${j}). Found after ${checks} checks in total.`, 'aha');
            yield v.frame(line + 1, 'One repeat is enough to break the rules, so return false');
            return false;
          }
          grid.mark(i, j, 'compare');
        }
        return true;
      };

      const row: [number, number][] = [];
      for (let k = 0; k < 9; k++) if (k !== c) row.push([r, k]);
      if (!(yield* scan(row, 10, `Row ${r}`))) return false;
      grid.mark(r, c, 'active');
      vars.set('checks', checks).mark('checks', 'active');
      const rowNote = firstCell
        ? `Compare the ${digit} at (${r}, ${c}) with the other 8 cells of row ${r}. No other ${digit}, so the row is fine.`
        : !rowSeen.has(r)
          ? `Row ${r}: 8 reads, no other ${digit}.`
          : !rescanned
            ? `Row ${r} again, now looking for ${an(digit)}. Nothing was kept from the last scan, so all 8 cells are read again.`
            : `Row ${r} again: 8 more reads, no other ${digit}.`;
      rescanned ||= rowSeen.has(r);
      rowSeen.add(r);
      yield v.frame(10, rowNote);

      const col: [number, number][] = [];
      for (let k = 0; k < 9; k++) if (k !== r) col.push([k, c]);
      if (!(yield* scan(col, 15, `Column ${c}`))) return false;
      grid.mark(r, c, 'active');
      vars.set('checks', checks).mark('checks', 'active');
      yield v.frame(15, `Column ${c}${colSeen.has(c) ? ' again' : ''}: 8 more reads, no other ${digit}.`);
      colSeen.add(c);

      const top = Math.floor(r / 3) * 3;
      const left = Math.floor(c / 3) * 3;
      const box: [number, number][] = [];
      for (let i = top; i < top + 3; i++) {
        for (let j = left; j < left + 3; j++) if (i !== r || j !== c) box.push([i, j]);
      }
      if (!(yield* scan(box, 23, `The box at (${top}, ${left})`))) return false;
      grid.mark(r, c, 'active');
      vars.set('checks', checks).mark('checks', 'active');
      yield v.frame(
        23,
        firstCell
          ? `Box from (${top}, ${left}) to (${top + 2}, ${left + 2}): no other ${digit}. That is ${checks - before} checks for one cell, where 27 sets need 3 lookups.`
          : `Box from (${top}, ${left})${boxSeen.has(top * 9 + left) ? ' again' : ''}: no other ${digit}. ${checks - before} checks for this cell, ${checks} so far.`,
      );
      boxSeen.add(top * 9 + left);
      grid.keep(r, c, 'done');
    }
  }

  grid.pointer('cell', null);
  vars.mark('checks', 'found');
  yield v.frame(
    30,
    `All ${filled} filled cells passed their three scans, so the board is valid. It took ${checks} checks; one pass with 27 sets needs ${filled * 3} lookups.`,
  );
  return true;
};

export default trace;
