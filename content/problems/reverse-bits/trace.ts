import type { TraceFn } from '@viz';

const bitsOf = (x: number) => Array.from({ length: 32 }, (_, k) => (x >>> (31 - k)) & 1);
const col = (bit: number) => 31 - bit;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const input = n | 0;
  const grid = v.grid('32-bit patterns (columns are bit positions)', [bitsOf(input), bitsOf(input), bitsOf(0)], {
    rowLabels: ['input', 'n', 'result'],
    colLabels: Array.from({ length: 32 }, (_, k) => String(31 - k)),
  });
  const setRow = (row: number, values: number[]) => values.forEach((value, c) => grid.set(row, c, value));
  const vars = v.vars();
  let result = 0;
  vars.set('n', input).set('result', result);
  yield v.frame(
    3,
    `result starts as 32 zeros.${input < 0 ? ` n = ${input} is negative only because its bit 31 is 1; here it is just a pattern of bits.` : ''} Plan: 32 rounds, each moving the lowest bit of n into the lowest bit of result.`,
  );

  for (let i = 0; i < 32; i++) {
    const bit = n & 1;
    result = (result << 1) | bit;
    setRow(2, bitsOf(result));
    grid.mark(0, col(i), 'active').mark(1, col(0), 'active').mark(2, col(0), 'found');
    vars.set('i', i).set('bit', bit).set('result', result).mark('result', 'active');
    const note =
      i === 0
        ? `Round 1: result << 1 is still all zeros, then | (n & 1) copies input bit 0 (a ${bit}) into bit 0 of result.`
        : i === 2
          ? `Round 3: input bit 2 (a ${bit}) enters at bit 0 while input bits 0 and 1 moved one column left. Reading result's low bits left to right gives input bits 0, 1, 2: the order is already reversed.`
          : i < 6
            ? `Round ${i + 1}: result << 1 pushes ${i === 1 ? 'the bit' : `the ${i} bits`} taken so far one column left, and input bit ${i} (a ${bit}) drops into bit 0.`
            : `Round ${i + 1}: input bit ${i} (a ${bit}) enters result at bit 0; the earlier bits move one column further left.`;
    yield v.frame(5, note, i === 2 ? 'insight' : undefined);

    n >>>= 1;
    setRow(1, bitsOf(n));
    grid.keep(0, col(i), 'done').mark(1, col(31), 'muted');
    vars.set('n', n | 0).mark('n', 'active');
    const shiftNote =
      i === 0
        ? `n >>>= 1 slides n one column right. >>> always brings in a 0 on the left (>> would copy the sign bit), and input bit 1 becomes n's lowest bit.`
        : i === 31
          ? 'After the 32nd shift n is all zeros: every one of its bits has moved into result.'
          : `n >>>= 1 brings input bit ${i + 1} to the bottom of n for the next round.`;
    yield v.frame(6, shiftNote);
  }

  for (let c = 0; c < 32; c++) grid.mark(2, c, 'found');
  vars.mark('result', 'found');
  const top = (result >>> 31) & 1;
  yield v.frame(
    8,
    `Input bit 0 was shifted left 31 times, so input bit i now sits at bit 31 − i. Bit 31 of result is ${top}, so Java reads the pattern as ${result}${top ? ' (negative)' : ''}.`,
  );
  return result;
};

export default trace;
