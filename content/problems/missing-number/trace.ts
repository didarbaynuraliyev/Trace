import type { TraceFn } from '@viz';

const bitsOf = (x: number, width: number) => Array.from({ length: width }, (_, k) => (x >>> (width - 1 - k)) & 1);

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const width = Math.max(3, 32 - Math.clz32(n));
  const arr = v.array('nums', nums);
  const blank = () => Array.from({ length: width }, () => '');
  const grid = v.grid(`bits (lowest ${width} of 32, the higher ones stay 0)`, [bitsOf(n, width), blank(), blank()], {
    rowLabels: ['missing', 'i', 'nums[i]'],
    colLabels: Array.from({ length: width }, (_, k) => String(width - 1 - k)),
  });
  const setRow = (row: number, values: (number | string)[]) => values.forEach((value, c) => grid.set(row, c, value));
  const vars = v.vars();
  const odd = v.set('waiting for a twin (missing = XOR of these)');
  let missing = n;
  odd.add(n).mark(n, 'active');
  vars.set('missing', missing).mark('missing', 'active');
  yield v.frame(
    3,
    `Idea: XOR in every number 0…${n} once from the index side and every value once from the array, so present numbers meet their twin. Indices stop at ${n - 1}, so ${n} goes in up front: missing = ${n}.`,
  );

  let shown = false;
  for (let i = 0; i < n; i++) {
    const value = nums[i];
    arr.pointer('i', i).mark(i, 'active');
    setRow(1, bitsOf(i, width));
    setRow(2, bitsOf(value, width));
    for (let c = 0; c < width; c++) {
      if (grid.get(1, c) === 1) grid.mark(1, c, 'compare');
      if (grid.get(2, c) === 1) grid.mark(2, c, 'compare');
    }
    vars.set('i', i).set('nums[i]', value).mark('nums[i]', 'active');
    yield v.frame(
      5,
      `Mix in index ${i} and value ${value}. Each of them cancels if its twin is already waiting, otherwise it starts waiting.`,
    );

    const before = bitsOf(missing, width);
    missing ^= i ^ value;
    const after = bitsOf(missing, width);
    setRow(0, after);
    after.forEach((b, c) => {
      if (b !== before[c]) grid.mark(0, c, b ? 'active' : 'done');
    });
    vars.set('missing', missing).mark('missing', 'active');
    arr.keep(i, 'done');

    const cancelled: number[] = [];
    let note: string;
    if (i === value) {
      note = `Index and value are both ${i}, and ${i} ^ ${i} = 0, so they cancel on the spot. missing stays ${missing}.`;
    } else {
      const parts: string[] = [];
      for (const x of [i, value]) {
        if (odd.has(x)) {
          odd.mark(x, 'done');
          cancelled.push(x);
          parts.push(`${x} meets its twin and cancels`);
        } else {
          odd.add(x).mark(x, 'active');
          parts.push(`${x} starts waiting`);
        }
      }
      const rest = odd.values.filter((x) => !cancelled.some((c) => c === x));
      note = `missing ^= ${i} ^ ${value} gives ${missing}: ${parts.join(', ')}. missing is now the XOR of {${rest.join(', ')}}.`;
    }
    const label = !shown && cancelled.length > 0 ? 'insight' : undefined;
    if (label) shown = true;
    yield v.frame(5, note, label);
    for (const x of cancelled) odd.delete(x);
  }

  arr.pointer('i', null);
  setRow(1, blank());
  setRow(2, blank());
  for (let c = 0; c < width; c++) grid.mark(0, c, 'found');
  odd.mark(missing, 'found');
  vars.mark('missing', 'found');
  yield v.frame(
    7,
    `Every number in 0…${n} except ${missing} showed up twice (once as an index or the starting ${n}, once as a value) and cancelled. ${missing} never appears as a value, so it alone survives.`,
  );
  return missing;
};

export default trace;
