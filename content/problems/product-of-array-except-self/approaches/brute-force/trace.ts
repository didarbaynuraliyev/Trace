import type { TraceFn } from '@viz';

const fmt = (x: number) => (x < 0 ? `(${x})` : `${x}`);

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const out = v.array('answer', nums.map(() => null));
  const vars = v.vars();
  const answer: number[] = new Array(n).fill(0);
  let multiplications = 0;
  vars.set('multiplications', multiplications);
  yield v.frame(
    4,
    `Division is not allowed, so for each index multiply the other ${n - 1} numbers from scratch.`,
  );

  for (let i = 0; i < n; i++) {
    let product = 1;
    arr.pointer('i', i).pointer('j', null).range(null);
    out.mark(i, 'active');
    vars.set('i', i).set('product', product).mark('product', 'active');
    yield v.frame(
      6,
      i === 0
        ? 'Start answer[0] from the empty product 1'
        : `Start over at 1 for index ${i}. Everything multiplied for index ${i - 1} is thrown away.`,
    );

    for (let j = 0; j < n; j++) {
      arr.pointer('j', j);
      vars.set('j', j);
      if (j === i) {
        arr.mark(j, 'muted');
        out.mark(i, 'active');
        yield v.frame(8, `j = i = ${i}: skip nums[${i}] itself`);
        continue;
      }
      const before = product;
      product = Math.imul(product, nums[j]);
      multiplications++;
      arr.mark(j, 'active');
      out.mark(i, 'active');
      vars.set('product', product).set('multiplications', multiplications).mark('product', 'active').mark('multiplications', 'active');
      yield v.frame(9, `product = ${fmt(before)} · ${fmt(nums[j])} = ${product}`);
    }

    answer[i] = product;
    arr.pointer('j', null);
    out.set(i, product).keep(i, 'found');
    vars.mark('product', 'found');
    yield v.frame(
      12,
      `answer[${i}] = ${product}. That took ${n - 1} multiplications for this one index.`,
    );
  }

  arr.pointer('i', null);
  vars.mark('multiplications', 'active');
  yield v.frame(
    14,
    `Done after ${multiplications} multiplications, n·(n − 1) for n = ${n}. At n = 2·10⁵ that is about 4·10¹⁰.`,
  );
  return answer;
};

export default trace;
