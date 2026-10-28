import type { TraceFn } from '@viz';

const bitsOf = (x: number, width: number) => Array.from({ length: width }, (_, k) => (x >>> (width - 1 - k)) & 1);
const ones = (x: number) => {
  let count = 0;
  for (let y = x >>> 0; y !== 0; y = (y & (y - 1)) >>> 0) count++;
  return count;
};
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ a: number; b: number }> = function* ({ a, b }, v) {
  const sum = (a + b) | 0;
  const width = a >= 0 && b >= 0 ? Math.max(4, 32 - Math.clz32(sum)) : 32;
  const col = (bit: number) => width - 1 - bit;
  const blank = () => Array.from({ length: width }, () => '');
  const grid = v.grid(
    width === 32 ? 'bits (all 32, negatives in two’s complement)' : `bits (lowest ${width} of 32, the higher ones stay 0)`,
    [bitsOf(a, width), bitsOf(b, width), blank()],
    { rowLabels: ['a', 'b', 'carry'], colLabels: Array.from({ length: width }, (_, k) => String(width - 1 - k)) },
  );
  const setRow = (row: number, values: (number | string)[]) => values.forEach((value, c) => grid.set(row, c, value));
  const markOnes = (row: number, x: number, mark: 'active' | 'compare' | 'found') => {
    for (let bit = 0; bit < width; bit++) if ((x >>> bit) & 1) grid.mark(row, col(bit), mark);
  };
  const vars = v.vars();
  vars.set('a', a).set('b', b).set('a + b', sum);
  yield v.frame(
    2,
    `Goal: ${a} + ${b} = ${sum} without +. Each round splits the job into "add every column, ignore carries" and "the carries still to add". a + b stays ${sum} the whole time.`,
  );

  let round = 0;
  let shown = false;
  while (b !== 0) {
    round++;
    const both = a & b;
    markOnes(0, both, 'active');
    markOnes(1, both, 'active');
    vars.mark('b', 'active');
    yield v.frame(
      3,
      both === 0
        ? `Round ${round}: b = ${b} is not 0, so something is left to add. No column has a 1 in both a and b, so this round produces no carry.`
        : `Round ${round}: b = ${b} is not 0, so something is left to add. ${plural(ones(both), 'column')} with a 1 in both a and b will produce a carry.`,
    );

    const carry = (a & b) << 1;
    const lost = (both >>> 31) & 1;
    setRow(2, bitsOf(carry, width));
    markOnes(2, carry, 'active');
    markOnes(0, both, 'compare');
    markOnes(1, both, 'compare');
    vars.set('carry', carry).mark('carry', 'active');
    yield v.frame(
      4,
      both === 0
        ? 'carry = (a & b) << 1 = 0: there is nothing to carry.'
        : lost && carry === 0
          ? 'carry = (a & b) << 1 = 0: the only 1 + 1 column is bit 31, and its carry falls off the end, exactly as Java’s own int addition drops it.'
          : `carry = (a & b) << 1 = ${carry}: every 1 + 1 column sends a 1 into the column to its left.${lost ? ' The carry out of bit 31 falls off the end, just as in Java’s own int addition.' : ''}`,
    );

    const before = bitsOf(a, width);
    a = a ^ b;
    setRow(0, bitsOf(a, width));
    bitsOf(a, width).forEach((bit, c) => {
      if (bit !== before[c]) grid.mark(0, c, 'active');
    });
    vars.set('a', a).mark('a', 'active');
    yield v.frame(5, `a = a ^ b = ${a}: each column added on its own, without carrying (1 + 0 = 1, 0 + 0 = 0, 1 + 1 = 0).`);

    b = carry;
    setRow(1, bitsOf(b, width));
    setRow(2, blank());
    markOnes(1, b, 'active');
    vars.set('b', b).set('a + b', (a + b) | 0).mark('a + b', 'found');
    const label = !shown ? 'insight' : undefined;
    shown = true;
    yield v.frame(
      6,
      b === 0
        ? `b = carry = 0. No carries are left, so a already holds the whole sum.`
        : `b = carry = ${b}. a + b is still ${sum}: nothing was lost, the carries just wait in b for the next round.`,
      label,
    );
  }

  vars.mark('a', 'found');
  markOnes(0, a, 'found');
  yield v.frame(3, round === 0 ? 'b is 0 from the start, so there is nothing to add.' : `b is 0 after ${plural(round, 'round')}, so the loop stops.`);
  yield v.frame(8, `a = ${a} is the sum, built only from AND, XOR and shifts.`);
  return a;
};

export default trace;
