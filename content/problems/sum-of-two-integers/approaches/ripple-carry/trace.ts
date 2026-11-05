import type { TraceFn } from '@viz';

const bitsOf = (x: number) => Array.from({ length: 32 }, (_, k) => (x >>> (31 - k)) & 1);
const col = (bit: number) => 31 - bit;
const xorRounds = (a: number, b: number) => {
  let rounds = 0;
  while (b !== 0) {
    const carry = (a & b) << 1;
    a ^= b;
    b = carry;
    rounds++;
  }
  return rounds;
};

const trace: TraceFn<{ a: number; b: number }> = function* ({ a, b }, v) {
  const blank = () => Array.from({ length: 32 }, (): number | string => '');
  const grid = v.grid('bits (all 32, negatives in two’s complement)', [bitsOf(a), bitsOf(b), blank(), blank()], {
    rowLabels: ['a', 'b', 'carry in', 'sum'],
    colLabels: Array.from({ length: 32 }, (_, k) => String(31 - k)),
  });
  const vars = v.vars();
  let sum = 0;
  let carry = 0;
  let visited = 0;
  grid.set(2, col(0), 0);
  vars.set('sum', sum).set('carry', carry).set('columns visited', visited);
  yield v.frame(
    4,
    'sum = 0, carry = 0. Plan: add a and b like a hardware ripple-carry adder, one column at a time from bit 0 to bit 31, passing the carry along.',
  );

  let explained = false;
  let i = 0;
  while (i < 32) {
    const mask = 1 << i;
    const x = (a & mask) !== 0 ? 1 : 0;
    const y = (b & mask) !== 0 ? 1 : 0;

    if (x === 0 && y === 0 && carry === 0) {
      let j = i;
      while (j < 31 && ((a >>> (j + 1)) & 1) === 0 && ((b >>> (j + 1)) & 1) === 0) j++;
      for (let k = i; k <= j; k++) {
        grid.set(2, col(k), 0).set(3, col(k), 0).mark(3, col(k), 'bad');
      }
      if (j < 31) grid.set(2, col(j + 1), 0);
      visited += j - i + 1;
      vars.set('mask', 1 << j).set('x', 0).set('y', 0).set('bit', 0).set('columns visited', visited).mark('columns visited', 'bad');
      yield v.frame(
        5,
        i === j
          ? `Column ${i}: 0 + 0 + carry 0. Nothing to add, but the loop still visits it.`
          : `Columns ${i} to ${j}: 0 + 0 + carry 0 in every one. The loop still runs these ${j - i + 1} rounds, computing x, y, bit and carry each time, and changes nothing.`,
      );
      i = j + 1;
      continue;
    }

    const carryIn = carry;
    const bit = x ^ y ^ carry;
    visited++;
    grid.mark(0, col(i), 'active').mark(1, col(i), 'active').mark(2, col(i), 'active');
    if (bit === 0) grid.set(3, col(i), 0);
    grid.mark(3, col(i), 'active');
    vars.set('mask', mask).set('x', x).set('y', y).set('bit', bit).set('columns visited', visited).mark('bit', 'active');
    yield v.frame(
      8,
      !explained
        ? `Column ${i}: x = ${x}, y = ${y}, carry = ${carryIn}. Three bits add up to ${x + y + carryIn}, so the column's digit is bit = x ^ y ^ carry = ${bit}.`
        : `Column ${i}: ${x} + ${y} + carry ${carryIn} = ${x + y + carryIn}, so bit = ${bit}.`,
    );

    carry = (x & y) | (carry & (x ^ y));
    if (i < 31) grid.set(2, col(i + 1), carry).mark(2, col(i + 1), 'active');
    vars.set('carry', carry).mark('carry', 'active');
    yield v.frame(
      9,
      i === 31
        ? carry === 1
          ? 'carry = 1 out of bit 31. There is no column 32, so it falls off the end, exactly as Java’s own int addition drops it.'
          : 'carry = 0 out of bit 31, so nothing falls off the end.'
        : !explained
          ? `carry = (x & y) | (carry & (x ^ y)) = ${carry}: it is 1 exactly when at least two of the three bits are 1, and it goes into column ${i + 1}.`
          : `carry = ${carry} into column ${i + 1}.`,
    );
    explained = true;

    if (bit === 1) {
      sum |= mask;
      grid.set(3, col(i), 1).mark(3, col(i), 'found');
      vars.set('sum', sum).mark('sum', 'active');
      yield v.frame(11, `sum |= mask sets bit ${i} of sum: sum = ${sum}.`);
    }
    i++;
  }

  vars.set('mask', 0).mark('mask', 'active');
  yield v.frame(
    5,
    'mask <<= 1 pushes the 1 past bit 31, so mask becomes 0 and the loop ends: always exactly 32 columns, whatever a and b are.',
  );

  const rounds = xorRounds(a, b);
  vars.set('XOR/AND rounds', rounds).mark('XOR/AND rounds', 'compare').mark('sum', 'found');
  yield v.frame(
    14,
    `sum = ${sum}. The ripple adder visited all 32 columns one bit at a time. The XOR/AND loop needs ${rounds} round${rounds === 1 ? '' : 's'} for ${a} + ${b}, because each of its rounds adds all 32 columns at once.`,
  );
  return sum;
};

export default trace;
