import type { TraceFn } from '@viz';

const WIDTH = 32;
const bitsOf = (x: number) => Array.from({ length: WIDTH }, (_, k) => (x >>> (WIDTH - 1 - k)) & 1);
const passes = (k: number) => `${k} pass${k === 1 ? '' : 'es'}`;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const col = (bit: number) => WIDTH - 1 - bit;
  const last = col(0);
  const grid = v.grid('bits (all 32)', [bitsOf(n), bitsOf(n)], {
    rowLabels: ['n as given', 'n now'],
    colLabels: Array.from({ length: WIDTH }, (_, k) => String(WIDTH - 1 - k)),
  });
  const setRow = (row: number, x: number) => bitsOf(x).forEach((b, c) => grid.set(row, c, b));
  const vars = v.vars();
  let count = 0;
  let wasted = 0;
  vars.set('count', count).set('passes', 0).set('passes on a 0', wasted);
  yield v.frame(
    3,
    'count = 0. This version checks every one of the 32 bit positions, one per pass, whether it holds a 1 or a 0.',
  );

  for (let i = 0; i < WIDTH; i++) {
    const bit = n & 1;
    count += bit;
    if (bit === 0) wasted++;
    grid.keep(0, col(i), bit ? 'found' : 'bad').mark(0, col(i), 'active').mark(1, last, 'active');
    vars.set('i', i).set('n & 1', bit).set('count', count).set('passes', i + 1).set('passes on a 0', wasted);
    vars.mark(bit ? 'count' : 'passes on a 0', bit ? 'active' : 'bad');
    yield v.frame(
      5,
      bit
        ? `Pass ${i + 1}: n & 1 = 1, so bit ${i} of the input is set and count = ${count}.`
        : n === 0
          ? `Pass ${i + 1}: n is already 0, so n & 1 = 0 again. Every remaining pass is pure overhead, but the loop always runs 32 times.`
          : `Pass ${i + 1}: n & 1 = 0, bit ${i} is 0. Nothing to add, but the pass still costs a step.`,
    );

    const before = n;
    n >>>= 1;
    setRow(1, n);
    grid.mark(1, last, 'compare');
    yield v.frame(
      6,
      i === WIDTH - 1
        ? 'n >>>= 1 shifts out the last bit. All 32 positions have been checked.'
        : before === 0
          ? `n is 0, so n >>>= 1 leaves it 0. ${passes(WIDTH - 1 - i)} still to go.`
          : n === 0
            ? `n >>>= 1 leaves n = 0: that was the last 1-bit, yet ${passes(WIDTH - 1 - i)} remain.`
            : i === 0
              ? 'n >>>= 1 moves every bit one column right, so bit 1 of the input is next. >>> shifts in a 0 on the left (>> would copy the sign bit).'
              : `n >>>= 1 moves every bit one column right, so bit ${i + 1} of the input is next.`,
    );
  }

  vars.mark('count', 'found').mark('passes on a 0', 'bad');
  yield v.frame(
    8,
    `Return ${count}. That took 32 passes, ${wasted} of them on 0-bits. The n & (n − 1) loop runs once per 1-bit: ${passes(count)} for this input.`,
  );
  return count;
};

export default trace;
