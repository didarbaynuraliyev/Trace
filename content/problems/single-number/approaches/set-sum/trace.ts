import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const distinct = v.set('distinct (every value once)');
  let total = 0;
  let distinctTotal = 0;
  vars.set('total', total).set('distinctTotal', distinctTotal);
  yield v.frame(
    5,
    'Every paired value is counted twice in the sum of nums but once in the sum of its distinct values. So 2·(distinct sum) − (sum) leaves only the lone value. Both sums are longs: they reach about 3·10¹⁴ at the limits.',
  );

  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    total += num;
    arr.pointer('num', i).mark(i, 'active');
    vars.set('num', num).set('total', total).mark('total', 'active');
    yield v.frame(7, `total += ${num}, so total = ${total}. Every copy goes into this sum.`);

    arr.keep(i, 'done');
    if (!distinct.has(num)) {
      distinct.add(num).mark(num, 'active');
      distinctTotal += num;
      vars.set('distinctTotal', distinctTotal).mark('distinctTotal', 'active');
      yield v.frame(
        9,
        distinct.size === 1
          ? `${num} is new, so the set stores it and distinctTotal = ${distinctTotal}. The set will end up with one entry per distinct value, about n / 2 of them.`
          : `${num} is new, so the set stores it and distinctTotal = ${distinctTotal}.`,
      );
    } else {
      distinct.mark(num, 'compare');
      vars.mark('distinctTotal', 'done');
      yield v.frame(8, `${num} is already in the set, so add() returns false and distinctTotal stays ${distinctTotal}.`);
    }
  }

  const result = (2 * distinctTotal - total) | 0;
  arr.pointer('num', null);
  if (nums.includes(result)) {
    arr.keep(nums.indexOf(result), 'found');
    distinct.mark(result, 'found');
  }
  vars.set('result', result).mark('result', 'found');
  yield v.frame(
    12,
    `2·${distinctTotal} − ${total} = ${result}. Each paired value appears twice on both sides and cancels; the lone value appears twice minus once.`,
  );
  return result;
};

export default trace;
