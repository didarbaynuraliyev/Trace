import type { TraceFn } from '@viz';

const labels = ['0', '1', '2', '3', '4', '5', '6', '7', '8'];
const an = (d: string) => (d === '8' ? 'an 8' : `a ${d}`);

interface Pass {
  group: string;
  start: (reads: number) => string;
  cells: (g: number) => [number, number][];
  fresh: number;
  check: number;
}

const passes: Pass[] = [
  {
    group: 'Row',
    start: () => 'Pass 1: rows. Each row gets a fresh set, and adding a digit that is already in the set is a repeat.',
    cells: (g) => Array.from({ length: 9 }, (_, k): [number, number] => [g, k]),
    fresh: 4,
    check: 7,
  },
  {
    group: 'Column',
    start: (reads) => `Every row is fine after ${reads} reads. Pass 2 reads the whole board again, this time column by column.`,
    cells: (g) => Array.from({ length: 9 }, (_, k): [number, number] => [k, g]),
    fresh: 13,
    check: 16,
  },
  {
    group: 'Box',
    start: (reads) =>
      `Every column is fine too, ${reads} reads so far. Pass 3 reads the board a third time, box by box. Box b starts at row (b / 3)·3, column (b % 3)·3.`,
    cells: (g) =>
      Array.from({ length: 9 }, (_, k): [number, number] => [Math.floor(g / 3) * 3 + Math.floor(k / 3), (g % 3) * 3 + (k % 3)]),
    fresh: 22,
    check: 25,
  },
];

const trace: TraceFn<{ board: string[][] }> = function* ({ board }, v) {
  const grid = v.grid('board', board, { rowLabels: labels, colLabels: labels });
  const vars = v.vars();
  const seen = v.set('seen  (digits in this group)');
  let reads = 0;
  vars.set('reads', reads);
  yield v.frame(3, 'Check the three rules one at a time: first every row, then every column, then every box.');

  for (const pass of passes) {
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) grid.keep(r, c, null);
    for (let g = 0; g < 9; g++) {
      const cells = pass.cells(g);
      const name = `${pass.group} ${g}`;
      seen.clear();
      vars.set('group', name);
      if (g === 0) {
        for (const [r, c] of cells) grid.mark(r, c, 'active');
        yield v.frame(pass.fresh, pass.start(reads));
      }

      const digits: string[] = [];
      for (let k = 0; k < cells.length; k++) {
        const [r, c] = cells[k];
        reads++;
        const digit = board[r][c];
        if (digit === '.') continue;
        if (seen.has(digit)) {
          const p = cells.findIndex(([i, j]) => board[i][j] === digit);
          const [pr, pc] = cells[p];
          for (let q = 0; q < k; q++) grid.mark(cells[q][0], cells[q][1], 'active');
          grid.keep(r, c, 'bad').keep(pr, pc, 'bad');
          seen.mark(digit, 'bad');
          vars.set('reads', reads).mark('reads', 'active');
          yield v.frame(pass.check, `${name} already has ${an(digit)}, at (${pr}, ${pc}), so adding the ${digit} at (${r}, ${c}) fails.`, 'aha');
          yield v.frame(pass.check + 1, 'One repeat is enough to break the rules, so return false');
          return false;
        }
        seen.add(digit);
        digits.push(digit);
      }

      for (const [r, c] of cells) grid.mark(r, c, 'active');
      vars.set('reads', reads).mark('reads', 'active');
      yield v.frame(
        pass.check,
        digits.length === 0
          ? `${name} is empty, so there is nothing to repeat.`
          : reads === 9
            ? `${name} holds ${digits.join(', ')}. Every add succeeded, so no digit is there twice.`
            : digits.length === 1
              ? `${name} holds only ${an(digits[0])}.`
              : `${name} holds ${digits.join(', ')}, all different.`,
      );
      for (const [r, c] of cells) grid.keep(r, c, 'done');
    }
  }

  vars.mark('reads', 'found');
  yield v.frame(
    30,
    `All 27 groups passed, so the board is valid. Every cell was read three times: ${reads} reads, where one pass with 27 sets reads each of the 81 cells once.`,
  );
  return true;
};

export default trace;
