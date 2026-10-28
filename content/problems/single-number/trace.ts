import type { TraceFn } from '@viz';

const widthFor = (values: readonly number[]) =>
  values.every((x) => x >= 0 && x < 256) ? 8 : values.every((x) => x >= 0 && x < 65536) ? 16 : 32;
const bitsOf = (x: number, width: number) => Array.from({ length: width }, (_, k) => (x >>> (width - 1 - k)) & 1);
const binary = (x: number, width: number) => bitsOf(x, width).join('');

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const width = widthFor(nums);
  const arr = v.array('nums', nums);
  const grid = v.grid(
    width === 32 ? 'bits (all 32, negatives in two’s complement)' : `bits (lowest ${width} of 32, the higher ones stay 0)`,
    [bitsOf(0, width), bitsOf(0, width)],
    { rowLabels: ['result', 'num'], colLabels: Array.from({ length: width }, (_, k) => String(width - 1 - k)) },
  );
  const vars = v.vars();
  const waiting = v.set('still waiting for a partner');
  let result = 0;
  vars.set('result', result);
  yield v.frame(3, 'result starts at 0 because x ^ 0 = x: nothing is mixed in until the first number arrives.');

  let shown = false;
  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    const numBits = bitsOf(num, width);
    arr.pointer('i', i).mark(i, 'active');
    numBits.forEach((b, c) => {
      grid.set(1, c, b);
      if (b) grid.mark(1, c, 'compare');
    });
    vars.set('num', num).mark('num', 'active');
    yield v.frame(
      4,
      num === 0
        ? 'num = 0 has no 1-bits, so XOR-ing it in will not change a single bit of result.'
        : `num = ${num} = ${binary(num, width)}. XOR flips exactly the columns where num has a 1.`,
    );

    result ^= num;
    const after = bitsOf(result, width);
    let on = 0;
    let off = 0;
    after.forEach((b, c) => {
      grid.set(0, c, b);
      if (numBits[c]) {
        grid.mark(0, c, b ? 'active' : 'done').mark(1, c, 'compare');
        if (b) on++;
        else off++;
      }
    });
    vars.set('result', result).mark('result', 'active');
    arr.keep(i, 'done');

    if (waiting.has(num)) {
      waiting.mark(num, 'done');
      arr.keep(nums.indexOf(num), 'done');
      const rest = waiting.values.filter((x) => x !== num);
      const label = !shown ? 'insight' : undefined;
      shown = true;
      yield v.frame(
        5,
        `Second ${num}: it flips the very same columns again, which undoes the first ${num} (x ^ x = 0, and order does not matter). result = ${result} is now the XOR of ${rest.length ? `{${rest.join(', ')}}` : 'nothing, which is 0'}.`,
        label,
      );
      waiting.delete(num);
    } else {
      waiting.add(num).mark(num, 'active');
      const flips =
        num === 0
          ? 'no column flips'
          : off === 0
            ? `${on} bit${on === 1 ? '' : 's'} turned on`
            : on === 0
              ? `${off} bit${off === 1 ? '' : 's'} cancelled (1 ^ 1 = 0)`
              : `${on} bit${on === 1 ? '' : 's'} turned on, ${off} cancelled (1 ^ 1 = 0)`;
      yield v.frame(
        5,
        `First ${num}: ${flips}. result = ${result} is the XOR of {${waiting.values.join(', ')}}, the values still waiting for a partner.`,
      );
    }
  }

  arr.pointer('i', null).keep(nums.indexOf(result), 'found');
  for (let c = 0; c < width; c++) grid.mark(0, c, 'found');
  waiting.mark(result, 'found');
  vars.mark('result', 'found');
  yield v.frame(7, `Every pair cancelled itself out, so only the value without a partner is left in result: ${result}.`);
  return result;
};

export default trace;
