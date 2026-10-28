import type { TraceFn } from '@viz';

const bitsOf = (x: number, width: number) => Array.from({ length: width }, (_, k) => (x >>> (width - 1 - k)) & 1);

const trace: TraceFn<{ n: number }> = function* ({ n }, v) {
  const width = Math.max(3, 32 - Math.clz32(n));
  const bits: number[] = new Array<number>(n + 1).fill(0);
  const arr = v.array('bits', bits.map((b, i) => (i === 0 ? b : null)));
  const blank = () => Array.from({ length: width }, () => '');
  const grid = v.grid(`binary (lowest ${width} bits)`, [blank(), blank()], {
    rowLabels: ['i', 'i >> 1'],
    colLabels: Array.from({ length: width }, (_, k) => String(width - 1 - k)),
  });
  const setRow = (row: number, values: (number | string)[]) => values.forEach((value, c) => grid.set(row, c, value));
  const vars = v.vars();
  arr.mark(0, 'found');
  yield v.frame(
    3,
    `bits has n + 1 = ${n + 1} slot${n === 0 ? '' : 's'}. bits[0] = 0 because 0 has no 1-bits. Every later slot is built from a smaller one that is already filled.`,
  );

  let shown = false;
  for (let i = 1; i <= n; i++) {
    const half = i >> 1;
    const low = i & 1;
    setRow(0, bitsOf(i, width));
    setRow(1, bitsOf(half, width));
    grid.mark(0, width - 1, low ? 'active' : 'done');
    arr.pointer('i', i).pointer('i >> 1', half).mark(i, 'active').mark(half, 'compare');
    vars.set('i', i).set('i >> 1', half).set('i & 1', low).mark('i & 1', 'active');
    yield v.frame(
      5,
      `i = ${i}, binary ${i.toString(2)}. Shifting right drops the last bit (a ${low}) and leaves binary ${half.toString(2)}, which is ${half}. Its count is already stored in bits[${half}].`,
    );

    bits[i] = bits[half] + low;
    arr.set(i, bits[i]).mark(i, 'found').mark(half, 'compare');
    const label = !shown && half >= 1 && low === 1 ? 'insight' : undefined;
    if (label) shown = true;
    yield v.frame(
      5,
      `bits[${i}] = bits[${half}] + ${low} = ${bits[half]} + ${low} = ${bits[i]}: the 1-bits of ${half}, plus one more only if the dropped bit was 1.`,
      label,
    );
  }

  arr.pointer('i', null).pointer('i >> 1', null);
  yield v.frame(7, `Each slot cost one lookup and one addition, so the whole table took O(n).`);
  return bits;
};

export default trace;
