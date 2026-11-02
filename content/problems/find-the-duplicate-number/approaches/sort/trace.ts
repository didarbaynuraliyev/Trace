import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const working = [...nums];
  const arr = v.array('nums  (modified in place — breaks rule 1!)', working);
  const vars = v.vars();

  vars.set('mutated input?', 'no');
  yield v.frame(2, 'Start with the caller\'s array; sorting brings equal values side by side');

  working.sort((a, b) => a - b);
  arr.setAll(working);
  for (let k = 0; k < working.length; k++) arr.mark(k, 'bad');
  vars.set('mutated input?', 'YES (forbidden)').mark('mutated input?', 'bad');
  yield v.frame(
    3,
    `Arrays.sort(nums) orders the array in O(n log n), but overwrites the caller's array in place`,
  );

  for (let i = 1; i < working.length; i++) {
    arr.pointer('i-1', i - 1).pointer('i', i);
    if (working[i] === working[i - 1]) {
      arr.keep([i - 1, i], 'found').mark(i, 'found');
      yield v.frame(6, `nums[${i}] == nums[${i - 1}] == ${working[i]}: return ${working[i]}`);
      return working[i];
    }
    arr.mark(i - 1, 'compare').mark(i, 'active').keep(i - 1, 'done');
    yield v.frame(5, `nums[${i - 1}] (${working[i - 1]}) ≠ nums[${i}] (${working[i]}), advance i`);
  }

  return -1;
};

export default trace;
