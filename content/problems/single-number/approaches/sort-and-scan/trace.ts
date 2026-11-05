import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  yield v.frame(
    3,
    'The two copies of a value can sit anywhere. Sorting puts them next to each other, so a partner is always the neighbour.',
  );

  nums.sort((a, b) => a - b);
  arr.setAll(nums);
  yield v.frame(
    3,
    `Sorted in place (the caller's array is reordered too). That costs O(n log n), about 18 comparisons per element at n = 3·10⁵. Pairs now start at even indices until the lone value shifts everything after it by one.`,
  );

  for (let i = 0; i + 1 < n; i += 2) {
    arr.pointer('i', i).mark(i, 'active').mark(i + 1, 'compare');
    vars.set('i', i).set('nums[i]', nums[i]).set('nums[i + 1]', nums[i + 1]);
    if (nums[i] !== nums[i + 1]) {
      arr.keep(i, 'found');
      vars.mark('nums[i]', 'found');
      yield v.frame(
        5,
        i === 0
          ? `nums[0] = ${nums[0]} but nums[1] = ${nums[1]}. In sorted order a copy of ${nums[0]} would have to be its neighbour, so ${nums[0]} has no partner.`
          : `nums[${i}] = ${nums[i]} but nums[${i + 1}] = ${nums[i + 1]}. Every value before index ${i} came in a pair, so ${nums[i]} is the one without a partner.`,
      );
      yield v.frame(6, `Return ${nums[i]}. The sort did O(n log n) work to find what one pass of XOR finds.`);
      return nums[i];
    }
    arr.keep([i, i + 1], 'done');
    yield v.frame(5, `nums[${i}] = nums[${i + 1}] = ${nums[i]}: a pair. Jump two places to i = ${i + 2}.`);
  }

  arr.pointer('i', null).keep(n - 1, 'found');
  vars.set('answer', nums[n - 1]).mark('answer', 'found');
  yield v.frame(
    9,
    n === 1
      ? `A single number has no pairs to check, so it is the answer: ${nums[0]}.`
      : `Every pair before the end matched, so the lone value is the largest one, left at the end: ${nums[n - 1]}.`,
  );
  return nums[n - 1];
};

export default trace;
