import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const seen = v.map('seen  (value → index)');
  vars.set('target', target);
  yield v.frame(3, `One pass. For every number, ask the map whether its partner ${target} − nums[i] was already seen.`);

  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    arr.pointer('i', i).mark(i, 'active');
    vars.set('i', i).set('need', need).mark('need', 'active');
    yield v.frame(5, `need = ${target} − ${nums[i]} = ${need}`);

    if (seen.has(need)) {
      const j = seen.get(need) as number;
      seen.mark(need, 'found');
      arr.keep([j, i], 'found');
      yield v.frame(7, `${need} is in the map at index ${j}, so the answer is [${j}, ${i}]`, 'aha');
      return [j, i];
    }
    arr.mark(i, 'active');
    yield v.frame(6, `${need} is not in the map yet`);

    seen.set(nums[i], i).mark(nums[i], 'active');
    arr.keep(i, 'done');
    yield v.frame(9, `Remember ${nums[i]} → ${i} for the numbers that come later`, i === 0 ? 'insight' : undefined);
  }
  yield v.frame(11, 'No pair adds up to the target');
  return [];
};

export default trace;
