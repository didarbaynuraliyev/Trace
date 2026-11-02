import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  vars.set('n', n);
  yield v.frame(3, `If nothing were missing, the array would hold 0…${n}. Their sum is known in advance, so subtract what is actually there.`);

  let total = (n * (n + 1)) / 2;
  vars.set('total', total).mark('total', 'active');
  yield v.frame(
    4,
    `0 + 1 + … + ${n} = ${n}·${n + 1} / 2 = ${total}. total is a long because n·(n + 1) reaches 9·10¹⁰ at n = 3·10⁵, far past the int limit.`,
  );

  for (let i = 0; i < n; i++) {
    const before = total;
    total -= nums[i];
    for (let k = 0; k < i; k++) arr.keep(k, 'done');
    arr.pointer('value', i).mark(i, 'active');
    vars.set('value', nums[i]).set('total', total).mark('total', 'active');
    yield v.frame(6, `Subtract ${nums[i]}: total = ${before} − ${nums[i]} = ${total}.`);
  }

  arr.keep(n - 1, 'done').pointer('value', null);
  vars.mark('total', 'found');
  yield v.frame(
    8,
    `Every present number was subtracted once, so the part of the full sum that is left over is the missing number: ${total}.`,
  );
  return total;
};

export default trace;
