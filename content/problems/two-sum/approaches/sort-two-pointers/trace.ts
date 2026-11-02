import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  v.array('nums', nums);
  const order = nums.map((_, i) => i);
  yield v.frame(3, 'Sorting would lose the original positions, so sort the indices instead of the values.');

  order.sort((a, b) => nums[a] - nums[b]);
  const sorted = v.array('values in sorted order', order.map((k) => nums[k]));
  const origin = v.array('original index', order);
  const vars = v.vars();
  vars.set('target', target);
  yield v.frame(7, 'Indices sorted by value. Now the smallest value is on the left and the largest on the right.');

  let lo = 0;
  let hi = nums.length - 1;
  while (lo < hi) {
    const sum = nums[order[lo]] + nums[order[hi]];
    sorted.pointer('lo', lo).pointer('hi', hi).range(lo, hi).mark(lo, 'active').mark(hi, 'active');
    origin.pointer('lo', lo).pointer('hi', hi);
    vars.set('lo', lo).set('hi', hi).set('sum', sum).mark('sum', 'active');
    if (sum === target) {
      sorted.keep([lo, hi], 'found');
      origin.keep([lo, hi], 'found');
      yield v.frame(13, `${nums[order[lo]]} + ${nums[order[hi]]} = ${target}. Answer: original indices [${order[lo]}, ${order[hi]}]`, 'aha');
      return [order[lo], order[hi]];
    }
    if (sum < target) {
      yield v.frame(16, `${sum} < ${target}: the left value is too small for any partner left, so move lo right`);
      sorted.keep(lo, 'done');
      lo++;
    } else {
      yield v.frame(18, `${sum} > ${target}: the right value is too big for any partner left, so move hi left`);
      sorted.keep(hi, 'done');
      hi--;
    }
  }
  yield v.frame(21, 'The pointers met without finding a pair');
  return [];
};

export default trace;
