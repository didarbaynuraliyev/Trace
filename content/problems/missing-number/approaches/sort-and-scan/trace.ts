import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  yield v.frame(
    3,
    `All of 0…${n} belong here except one. In sorted order every number would sit at its own index, up to the gap.`,
  );

  const sorted = [...nums].sort((a, b) => a - b);
  arr.setAll(sorted);
  yield v.frame(
    3,
    `Sorted in place (the caller's array is reordered too). Now nums[i] == i for every i before the missing number, and the gap shifts everything after it by one.`,
  );

  for (let i = 0; i < n; i++) {
    arr.pointer('i', i).mark(i, 'active');
    vars.set('i', i).set('nums[i]', sorted[i]).mark('nums[i]', 'active');
    if (sorted[i] !== i) {
      arr.keep(i, 'bad');
      yield v.frame(
        5,
        `nums[${i}] = ${sorted[i]}, not ${i}. Every smaller number sat at its own index, so ${i} is the one that never came.`,
      );
      vars.set('answer', i).mark('answer', 'found');
      yield v.frame(6, `Return ${i}. The sort did O(n log n) work to find a gap that one pass could have found.`);
      return i;
    }
    arr.keep(i, 'done');
    yield v.frame(5, `nums[${i}] = ${i}, so ${i} is present. Move on.`);
  }

  arr.pointer('i', null);
  vars.set('answer', n).mark('answer', 'found');
  yield v.frame(9, `Every index i holds i, so 0…${n - 1} are all present. The missing number is n = ${n}.`);
  return n;
};

export default trace;
