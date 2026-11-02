import type { ArrayHandle, Frame, GridHandle, MapHandle, TraceFn, VarsHandle, Viz } from '@viz';

const LIMIT = 1500;

interface Ctx {
  v: Viz;
  n: number;
  grid: GridHandle;
  row: ArrayHandle;
  vars: VarsHandle;
  found: MapHandle;
  queens: number[];
  used: boolean[];
  previous: number[] | null;
  result: string[][];
  arrangements: number;
  pairs: number;
  frames: number;
  shownDoomed: boolean;
  shownValid: boolean;
  shownUnchecked: boolean;
}

const at = (r: number, c: number) => `(${r}, ${c})`;
const list = (q: number[]) => `[${q.join(', ')}]`;
const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function* show(ctx: Ctx, line: number, note: string): Generator<Frame, void, void> {
  if (ctx.frames >= LIMIT) return;
  ctx.frames++;
  yield ctx.v.frame(line, note);
}

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const labels = Array.from({ length: n }, (_, i) => String(i));
  const ctx: Ctx = {
    v,
    n,
    grid: v.grid('board', Array.from({ length: n }, () => Array.from({ length: n }, () => '.')), { rowLabels: labels, colLabels: labels }),
    row: v.array('queens  (column of the queen in each row)', Array.from({ length: n }, () => null)),
    vars: v.vars(),
    found: v.map('result'),
    queens: new Array(n).fill(0),
    used: new Array(n).fill(false),
    previous: null,
    result: [],
    arrangements: 0,
    pairs: 0,
    frames: 0,
    shownDoomed: false,
    shownValid: false,
    shownUnchecked: false,
  };
  ctx.vars.set('arrangements', 0).set('pair checks', 0);
  yield* show(
    ctx,
    4,
    `Ignore the diagonals while building: give every row a different column, which allows ${plural(factorial(n), 'arrangement')}, and test the diagonals only once the board is full.`,
  );
  yield* permute(ctx, 0);
  ctx.row.pointer('row', null);
  ctx.vars.mark('arrangements', 'active');
  const skipped = ctx.frames >= LIMIT ? 'The animation skipped the later arrangements, which repeat the same pattern. ' : '';
  yield v.frame(
    5,
    `${skipped}Checked ${plural(ctx.arrangements, 'arrangement')} with ${plural(ctx.pairs, 'pair check')} to find ${ctx.result.length ? `${ctx.result.length} board${ctx.result.length === 1 ? '' : 's'}` : 'no board'}. At n = 9 that is 362,880 arrangements, where checking each queen as it is placed tries only 72,378 squares.`,
  );
  return ctx.result;
};

function* permute(ctx: Ctx, row: number): Generator<Frame, void, void> {
  const { n, queens, used, grid } = ctx;
  if (row === n) {
    yield* validate(ctx);
    return;
  }
  for (let col = 0; col < n; col++) {
    if (used[col]) continue;
    const detailed = ctx.arrangements < 2;
    used[col] = true;
    queens[row] = col;
    for (let c = 0; c < n; c++) grid.set(row, c, c === col ? 'Q' : '.');
    ctx.row.set(row, col).pointer('row', row).mark(row, 'active');
    if (detailed) {
      grid.mark(row, col, 'active');
      const attacker = queens.slice(0, row).findIndex((c, r) => Math.abs(c - col) === row - r);
      if (attacker >= 0) grid.mark(attacker, queens[attacker], 'compare');
      yield* show(
        ctx,
        21,
        row === 0
          ? `Row 0 takes column ${col}, the first free column`
          : attacker >= 0
            ? ctx.shownUnchecked
              ? `Row ${row} takes column ${col}, on a diagonal with ${at(attacker, queens[attacker])}. Still unchecked.`
              : `Row ${row} takes column ${col}, the first column no earlier row uses. It already shares a diagonal with the queen at ${at(attacker, queens[attacker])}, but nothing checks that yet.`
            : `Row ${row} takes column ${col}, the first column no earlier row uses`,
      );
      if (attacker >= 0) ctx.shownUnchecked = true;
    }
    yield* permute(ctx, row + 1);
    used[col] = false;
    grid.set(row, col, '.');
    ctx.row.set(row, null);
    if (ctx.arrangements < 2 && row > 0) {
      ctx.row.pointer('row', row);
      grid.mark(row, col, 'active');
      let next = col + 1;
      while (next < n && used[next]) next++;
      yield* show(
        ctx,
        23,
        next < n
          ? `Undo row ${row}: column ${col} is free again, and the loop moves on to column ${next} for this row`
          : `Undo row ${row}: column ${col} is free again, but no later column is free for row ${row}, so go back to row ${row - 1}`,
      );
    }
  }
}

function* validate(ctx: Ctx): Generator<Frame, void, void> {
  const { n, queens, grid, vars } = ctx;
  ctx.arrangements++;
  const current = [...queens];
  const prev = ctx.previous;
  ctx.previous = current;
  let changed = 0;
  if (prev) while (changed < n && prev[changed] === current[changed]) changed++;
  vars.set('arrangements', ctx.arrangements).mark('arrangements', 'active');
  ctx.row.pointer('row', null);

  const firstValid = !ctx.shownValid && isValid(queens);
  let clash: [number, number] | null = null;
  for (let a = 0; a < n && !clash; a++) {
    for (let b = a + 1; b < n; b++) {
      ctx.pairs++;
      if (Math.abs(queens[a] - queens[b]) === b - a) {
        clash = [a, b];
        break;
      }
      if (firstValid) {
        vars.set('pair checks', ctx.pairs).mark('pair checks', 'active');
        grid.mark(a, queens[a], 'active').mark(b, queens[b], 'compare');
        yield* show(
          ctx,
          30,
          `Rows ${a} and ${b}: the columns differ by ${Math.abs(queens[a] - queens[b])} and the rows by ${b - a}, so they are not on one diagonal`,
        );
      }
    }
  }
  vars.set('pair checks', ctx.pairs).mark('pair checks', 'active');

  if (clash) {
    const [a, b] = clash;
    grid.mark(a, queens[a], 'bad').mark(b, queens[b], 'bad');
    ctx.row.mark([a, b], 'bad');
    const why = `rows ${a} and ${b} are ${b - a} apart and so are their columns ${queens[a]} and ${queens[b]}: one diagonal`;
    let note: string;
    if (ctx.arrangements === 1) {
      note = `The board is full: ${list(current)}. Only now are the diagonals checked, and ${why}. Return false.`;
    } else if (prev && b < changed) {
      if (!ctx.shownDoomed) {
        ctx.shownDoomed = true;
        note = `${list(current)} fails on the same pair: rows ${a} and ${b} did not change, so they still clash. Only rows ${changed} and below were rearranged, which was wasted work: this was doomed as soon as row ${b} was filled.`;
      } else {
        note = `${list(current)}: rows ${a} and ${b} clash again, unchanged since the last arrangement. Another wasted board.`;
      }
    } else {
      note = `${list(current)}: ${why}. Rejected after ${countPairs(a, b, n)} pair check${countPairs(a, b, n) === 1 ? '' : 's'}.`;
    }
    yield* show(ctx, 31, note);
    return;
  }

  const rows = current.map((col) => Array.from({ length: n }, (_, c) => (c === col ? 'Q' : '.')).join(''));
  ctx.result.push(rows);
  const k = ctx.result.length - 1;
  ctx.found.set(k, rows).mark(k, 'found');
  current.forEach((col, r) => grid.mark(r, col, 'found'));
  ctx.shownValid = true;
  yield* show(
    ctx,
    12,
    n === 1
      ? 'A single queen has no other queen to clash with, so [0] is a solution. Draw it and record it.'
      : firstValid
        ? `All ${(n * (n - 1)) / 2} pairs are on different diagonals, so ${list(current)} is a solution. Draw it as ${n} strings and record it.`
        : `${list(current)} passes every pair check: record it`,
  );
}

function isValid(queens: number[]): boolean {
  for (let a = 0; a < queens.length; a++) {
    for (let b = a + 1; b < queens.length; b++) {
      if (Math.abs(queens[a] - queens[b]) === b - a) return false;
    }
  }
  return true;
}

function countPairs(a: number, b: number, n: number): number {
  let count = 0;
  for (let x = 0; x < a; x++) count += n - 1 - x;
  return count + (b - a);
}

export default trace;
