import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  vars.set('target', target).set('checks', 0);
  yield v.frame(3, `Try every pair (i, j) with i < j and test whether the two numbers add up to ${target}.`);

  let checks = 0;
  for (let i = 0; i < nums.length; i++) {
    arr.pointer('i', i).pointer('j', null);
    vars.set('i', i);
    for (let j = i + 1; j < nums.length; j++) {
      checks++;
      arr.pointer('j', j).mark(i, 'active').mark(j, 'compare');
      vars.set('j', j).set('checks', checks).mark('checks', 'active');
      const sum = nums[i] + nums[j];
      if (sum === target) {
        arr.keep([i, j], 'found');
        yield v.frame(6, `${nums[i]} + ${nums[j]} = ${target}. Found, but it took ${checks} checks.`, 'aha');
        return [i, j];
      }
      yield v.frame(5, `${nums[i]} + ${nums[j]} = ${sum}, not ${target}`);
    }
    arr.keep(i, 'done');
  }
  yield v.frame(10, 'No pair adds up to the target');
  return [];
};

export default trace;
