import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  let lo = 0;
  let hi = nums.length - 1;
  let discarded = false;
  const count = (k: number) => `${k} candidate${k === 1 ? '' : 's'}`;
  const span = (a: number, b: number) => (a === b ? `index ${a}` : `indices ${a}…${b} (${b - a + 1} values)`);
  const mute = (from: number, to: number) => {
    for (let k = from; k <= to; k++) arr.keep(k, 'muted');
  };

  vars.set('target', target).set('lo', lo).set('hi', hi);
  arr.pointer('lo', lo).pointer('hi', hi).range(lo, hi);
  yield v.frame(4, `The shaded window [lo, hi] holds every index where ${target} could still be. Right now that is the whole array.`);

  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    vars.set('mid', mid).set('nums[mid]', nums[mid]).mark('mid', 'active');
    arr.pointer('mid', mid).mark(mid, 'active');
    yield v.frame(6, `${count(hi - lo + 1)} left. Probe the middle one: mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid}.`);

    if (nums[mid] === target) {
      arr.keep(mid, 'found');
      vars.mark('nums[mid]', 'found');
      yield v.frame(8, `nums[${mid}] = ${target}, the value we want. Return ${mid}.`, 'aha');
      return mid;
    }

    const label = discarded ? undefined : 'insight';
    discarded = true;
    if (nums[mid] < target) {
      arr.mark(mid, 'compare');
      yield v.frame(10, `nums[${mid}] = ${nums[mid]} < ${target}, so ${target} can only be right of mid${mid > lo ? `. Everything from lo to mid is ${nums[mid]} or less.` : '.'}`);
      mute(lo, mid);
      const oldLo = lo;
      lo = mid + 1;
      vars.set('lo', lo).mark('lo', 'active');
      arr.pointer('lo', lo);
      if (lo <= hi) arr.range(lo, hi);
      else arr.range(null);
      yield v.frame(11, `Discard ${span(oldLo, mid)} with that one comparison: lo = mid + 1 = ${lo}.`, label);
    } else {
      arr.mark(mid, 'compare');
      yield v.frame(10, `nums[${mid}] = ${nums[mid]} > ${target}, so ${target} can only be left of mid${mid < hi ? `. Everything from mid to hi is ${nums[mid]} or more.` : '.'}`);
      mute(mid, hi);
      const oldHi = hi;
      hi = mid - 1;
      vars.set('hi', hi).mark('hi', 'active');
      arr.pointer('hi', hi >= 0 ? hi : null);
      if (lo <= hi) arr.range(lo, hi);
      else arr.range(null);
      yield v.frame(13, `Discard ${span(mid, oldHi)} with that one comparison: hi = mid − 1 = ${hi}.`, label);
    }
    arr.pointer('mid', null);
    vars.set('mid', '–').set('nums[mid]', '–');
  }

  yield v.frame(16, `lo = ${lo} passed hi = ${hi}: the window is empty, so ${target} is not in the array. Return −1.`, 'aha');
  return -1;
};

export default trace;
