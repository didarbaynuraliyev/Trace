import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const seen = v.set('seen');
  yield v.frame(3, 'Start with an empty set. It will remember every value the scan has passed.');

  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    arr.pointer('i', i).mark(i, 'active');
    if (seen.has(num)) {
      const first = nums.indexOf(num);
      seen.mark(num, 'bad');
      arr.keep([first, i], 'bad');
      yield v.frame(5, `${num} is already in the set: it was passed at index ${first}, so this is a repeat`, 'aha');
      yield v.frame(6, 'One repeat is enough, so return true without scanning the rest');
      return true;
    }
    yield v.frame(5, `${num} is not in the set, so this is the first time we meet it`);

    seen.add(num).mark(num, 'active');
    arr.keep(i, 'done');
    yield v.frame(8, `Remember ${num} so a later copy is caught with one lookup`, i === 1 ? 'insight' : undefined);
  }
  arr.pointer('i', null);
  yield v.frame(10, `All ${nums.length} values went into the set without a hit, so they are all different`);
  return false;
};

export default trace;
