import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const bitsOf = (x: number, width: number) => Array.from({ length: width }, (_, k) => (x >>> (width - 1 - k)) & 1);
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const width = Math.max(3, 32 - Math.clz32(n));
  const last = width - 1;
  const bits: number[] = new Array<number>(n + 1).fill(0);
  const arr = v.array('bits', bits.map((b, i) => (i === 0 ? b : null)));
  const grid = v.grid(`x in binary (lowest ${width} bits)`, [Array.from({ length: width }, () => '')], {
    rowLabels: ['x'],
    colLabels: Array.from({ length: width }, (_, k) => String(width - 1 - k)),
  });
  const vars = v.vars();
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  let steps = 0;
  vars.set('shift steps', steps);
  arr.mark(0, 'found');
  yield v.frame(
    3,
    `bits has n + 1 = ${plural(n + 1, 'slot')}, all 0, so bits[0] = 0 is already right. Every other number gets its 1-bits counted from scratch.`,
  );

  for (let i = 1; i <= n; i++) {
    let x = i;
    const half = i >> 1;
    let own = 0;
    if (live()) {
      bitsOf(x, width).forEach((b, c) => grid.set(0, c, b));
      arr.pointer('i', i).set(i, 0).mark(i, 'active');
      if (half >= 1) arr.mark(half, 'compare');
      vars.set('i', i).set('x', x).set('steps for i', own);
      yield v.frame(
        5,
        half >= 1
          ? `x = i = ${i} (binary ${i.toString(2)}). bits[${half}] already holds the count for ${half} (binary ${half.toString(2)}), which is x without its last bit, yet this version starts over from x.`
          : `x = i = ${i} (binary ${i.toString(2)}). Peel off its bits one at a time.`,
      );
    }

    while (x !== 0) {
      const low = x & 1;
      bits[i] += low;
      steps++;
      own++;
      if (live()) {
        grid.mark(0, last, low ? 'found' : 'bad');
        arr.set(i, bits[i]).mark(i, 'active');
        vars.set('x & 1', low).set('shift steps', steps).set('steps for i', own).mark('shift steps', 'active');
        yield v.frame(7, low ? `x & 1 = 1, so bits[${i}] = ${bits[i]}.` : `x & 1 = 0: nothing to add, but it is still a step.`);
      }

      x >>= 1;
      if (live()) {
        bitsOf(x, width).forEach((b, c) => grid.set(0, c, b));
        grid.mark(0, last, 'compare');
        vars.set('x', x);
        yield v.frame(
          8,
          x === 0 ? 'x >>= 1 drops the last bit and x becomes 0.' : `x >>= 1 drops the last bit: x = ${x} (binary ${x.toString(2)}).`,
        );
      }
    }

    arr.set(i, bits[i]);
    if (live()) {
      arr.keep(i, 'done').mark(i, 'found');
      vars.mark('steps for i', 'active');
      yield v.frame(
        6,
        `x = 0, so ${i} is done: bits[${i}] = ${bits[i]} after ${plural(own, 'step')}, one per binary digit. The table lookup bits[${half}] + ${i & 1} would have given it in one.`,
      );
    }
  }

  arr.pointer('i', null);
  bitsOf(0, width).forEach((b, c) => grid.set(0, c, b));
  if (n >= 1) vars.set('i', n).set('x', 0);
  vars.set('shift steps', steps).mark('shift steps', 'active');
  if (n === 0) {
    yield v.frame(11, 'n = 0, so the only entry is bits[0] = 0 and there is nothing to count. Return [0].');
    return bits;
  }
  yield v.frame(
    11,
    `${budget < 0 ? 'The animation skipped the later numbers, which repeat the same pattern. ' : ''}Done after ${plural(steps, 'shift step')} for ${plural(n, 'number')}, where the DP does ${plural(n, 'lookup')}. At n = 10⁵ that is about 1.6·10⁶ steps against 10⁵: 16 times the work, though both finish in a few milliseconds.`,
  );
  return bits;
};

export default trace;
