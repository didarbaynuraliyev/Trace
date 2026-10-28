import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const bars = v.array('nums', nums, { style: 'bars' });
  const vars = v.vars();
  let lo = 0;
  let hi = nums.length - 1;
  let discarded = false;
  const mute = (from: number, to: number) => {
    for (let k = from; k <= to; k++) bars.keep(k, 'muted');
  };
  const show = () => {
    bars.pointer('lo', lo).pointer('hi', hi).range(lo, hi);
    vars.set('lo', lo).set('hi', hi);
  };

  show();
  yield v.frame(4, 'The bars climb, may drop once, then climb again. The minimum is right after the drop, or at index 0 if there is none. [lo, hi] always contains it.');

  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    vars.set('mid', mid).mark('mid', 'active');
    bars.pointer('mid', mid).mark(mid, 'active');
    yield v.frame(6, `${hi - lo + 1} candidates in [${lo}, ${hi}]. Look at the middle: mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid}.`);

    bars.mark(mid, 'active').mark(hi, 'compare');
    const label = discarded ? undefined : 'insight';
    discarded = true;
    if (nums[mid] > nums[hi]) {
      yield v.frame(7, `nums[mid] = ${nums[mid]} > nums[hi] = ${nums[hi]}. Going from mid to hi the values fall, so the drop is somewhere after mid.`);
      mute(lo, mid);
      lo = mid + 1;
      show();
      vars.mark('lo', 'active');
      yield v.frame(8, `Everything from lo to mid sits before the drop and is bigger than nums[hi], so none of it is the minimum: lo = mid + 1 = ${lo}.`, label);
    } else {
      yield v.frame(7, `nums[mid] = ${nums[mid]} < nums[hi] = ${nums[hi]}. From mid to hi the bars only climb, so there is no drop in that stretch.`);
      mute(mid + 1, hi);
      hi = mid;
      show();
      vars.mark('hi', 'active');
      yield v.frame(10, `Nothing right of mid can be smaller than ${nums[mid]}. The minimum is mid or to its left, so keep mid: hi = mid = ${hi}.`, label);
    }
    bars.pointer('mid', null);
    vars.set('mid', '–');
  }

  bars.keep(lo, 'found');
  vars.mark('lo', 'found');
  yield v.frame(13, `lo = hi = ${lo}: one candidate is left, so the minimum is nums[${lo}] = ${nums[lo]}.`, 'aha');
  return nums[lo];
};

export default trace;
