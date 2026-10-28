import type { TraceFn } from '@viz';

const widthFor = (n: number) => (n < 256 ? 8 : n < 65536 ? 16 : 32);
const bitsOf = (x: number, width: number) => Array.from({ length: width }, (_, k) => (x >>> (width - 1 - k)) & 1);
const lowestBit = (x: number) => 31 - Math.clz32(x & -x);
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const width = widthFor(n);
  const col = (bit: number) => width - 1 - bit;
  const blank = () => Array.from({ length: width }, () => '');
  const grid = v.grid(
    width === 32 ? 'bits (all 32)' : `bits (lowest ${width} of 32, the higher ones are 0)`,
    [bitsOf(n, width), blank(), blank()],
    { rowLabels: ['n', 'n − 1', 'n & (n − 1)'], colLabels: Array.from({ length: width }, (_, k) => String(width - 1 - k)) },
  );
  const setRow = (row: number, values: (number | string)[]) => values.forEach((value, c) => grid.set(row, c, value));
  const vars = v.vars();
  const dropped = v.set('1-bits erased (one per loop pass)');
  let count = 0;
  vars.set('n', n).set('count', count);
  yield v.frame(3, 'count starts at 0. Every pass of the loop will erase exactly one 1-bit of n and count it.');

  let shown = false;
  while (n !== 0) {
    const p = lowestBit(n);
    grid.mark(0, col(p), 'active');
    vars.mark('n', 'active');
    yield v.frame(4, `n = ${n} is not 0, so at least one 1-bit is left. The lowest one is bit ${p}.`);

    const minus = n - 1;
    setRow(1, bitsOf(minus, width));
    grid.mark(0, col(p), 'active');
    for (let b = 0; b <= p; b++) grid.mark(1, col(b), 'compare');
    yield v.frame(
      5,
      `n − 1 = ${minus}. Subtracting 1 borrows from bit ${p}: it becomes 0${p === 0 ? '' : ` and the ${plural(p, 'zero')} below it become 1s`}. Every bit above bit ${p} stays the same.`,
    );

    const next = n & minus;
    setRow(2, bitsOf(next, width));
    grid.mark(0, col(p), 'found');
    for (let b = 0; b <= p; b++) grid.mark(1, col(b), 'compare').mark(2, col(b), 'done');
    const label = !shown ? 'insight' : undefined;
    shown = true;
    yield v.frame(
      5,
      `n & (n − 1) = ${next}. Above bit ${p} the two rows agree, so those bits survive. From bit ${p} down they disagree, so they all become 0: exactly one 1-bit vanished.`,
      label,
    );

    n = next;
    count++;
    setRow(0, bitsOf(n, width));
    setRow(1, blank());
    setRow(2, blank());
    dropped.add(`bit ${p}`).mark(`bit ${p}`, 'found');
    vars.set('n', n).set('count', count).mark('count', 'active');
    yield v.frame(
      6,
      n === 0
        ? `That was the last 1-bit, so count = ${count}.`
        : `count = ${count}. The next pass jumps straight to the next 1-bit (bit ${lowestBit(n)})${lowestBit(n) > p + 1 ? ', skipping the zeros in between' : ''}.`,
    );
  }

  vars.mark('n', 'done').mark('count', 'found');
  yield v.frame(4, 'n is 0: every 1-bit has been erased, so the loop stops.');
  yield v.frame(8, `The loop ran once per 1-bit, so n had ${plural(count, 'bit')} set to 1.`);
  return count;
};

export default trace;
