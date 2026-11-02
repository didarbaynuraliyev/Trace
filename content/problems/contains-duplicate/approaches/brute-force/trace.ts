import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  vars.set('checks', 0);
  yield v.frame(3, 'No memory at all: compare every pair (i, j) with i < j and look for two equal values.');

  let checks = 0;
  for (let i = 0; i < nums.length; i++) {
    const after = nums.length - 1 - i;
    arr.pointer('i', i).pointer('j', null).mark(i, 'active');
    vars.set('i', i);
    yield v.frame(
      3,
      after === 0
        ? `i = ${i} is the last index, so there is nothing after it left to compare`
        : after === 1
          ? `Fix i = ${i}: only one value is left after ${nums[i]} to compare with`
          : `Fix i = ${i}: ${nums[i]} has to be compared with each of the ${after} values after it`,
    );

    for (let j = i + 1; j < nums.length; j++) {
      checks++;
      arr.pointer('j', j).mark(i, 'active').mark(j, 'compare');
      vars.set('j', j).set('checks', checks).mark('checks', 'active');
      if (nums[i] === nums[j]) {
        arr.keep([i, j], 'bad');
        yield v.frame(6, `${nums[i]} == ${nums[j]}: a repeat. Found, but it took ${checks} checks.`, 'aha');
        return true;
      }
      yield v.frame(5, `${nums[i]} ≠ ${nums[j]}, so this pair is not a repeat`);
    }
    arr.keep(i, 'done');
  }

  arr.pointer('i', null).pointer('j', null);
  vars.mark('checks', 'active');
  yield v.frame(
    10,
    `All ${checks} pairs differ, so every value is unique. That is n·(n − 1)/2 checks, which explodes as n grows.`,
  );
  return false;
};

export default trace;
