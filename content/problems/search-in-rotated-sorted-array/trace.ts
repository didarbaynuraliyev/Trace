import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const bars = v.array('nums', nums, { style: 'bars' });
  const vars = v.vars();
  let lo = 0;
  let hi = nums.length - 1;
  let discarded = false;
  const indices = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
  const mute = (from: number, to: number) => {
    for (let k = from; k <= to; k++) bars.keep(k, 'muted');
  };
  const show = () => {
    vars.set('lo', lo).set('hi', hi);
    bars.pointer('lo', lo < nums.length ? lo : null).pointer('hi', hi >= 0 ? hi : null);
    if (lo <= hi) bars.range(lo, hi);
    else bars.range(null);
  };

  vars.set('target', target);
  show();
  yield v.frame(4, `Search the whole array for ${target}. It is sorted except for at most one drop, so splitting at mid always leaves one half that climbs without a break.`);

  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    vars.set('mid', mid).mark('mid', 'active');
    bars.pointer('mid', mid).mark(mid, 'active');
    yield v.frame(6, `${hi - lo + 1} candidate${hi === lo ? '' : 's'} in [${lo}, ${hi}]. Probe mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid}.`);

    if (nums[mid] === target) {
      bars.keep(mid, 'found');
      yield v.frame(8, `nums[${mid}] = ${target}, the target. Return ${mid}.`, 'aha');
      return mid;
    }

    const label = discarded ? undefined : 'insight';
    discarded = true;
    if (nums[lo] <= nums[mid]) {
      bars.mark(indices(lo, mid), 'compare').mark(mid, 'active');
      yield v.frame(10, `nums[mid] = ${nums[mid]} is not ${target}. nums[lo] = ${nums[lo]} ≤ nums[mid] = ${nums[mid]}, so lo…mid has no drop: the left half is sorted and covers ${nums[lo]} to ${nums[mid]}.`);
      if (nums[lo] <= target && target < nums[mid]) {
        bars.mark(indices(lo, mid), 'compare');
        yield v.frame(11, `${nums[lo]} ≤ ${target} < ${nums[mid]}: the target fits inside the sorted left half, so it can only be there.`);
        mute(mid, hi);
        hi = mid - 1;
        show();
        vars.mark('hi', 'active');
        yield v.frame(12, `Drop mid and the right half: hi = mid − 1 = ${hi}.`, label);
      } else {
        bars.mark(indices(lo, mid), 'compare');
        yield v.frame(11, `${target} is outside ${nums[lo]}…${nums[mid]}, so it isn't in the sorted left half. If it exists, it is right of mid.`);
        mute(lo, mid);
        lo = mid + 1;
        show();
        vars.mark('lo', 'active');
        yield v.frame(14, `Drop the left half and mid: lo = mid + 1 = ${lo}.`, label);
      }
    } else {
      bars.mark(indices(mid, hi), 'compare').mark(mid, 'active');
      yield v.frame(10, `nums[mid] = ${nums[mid]} is not ${target}. nums[lo] = ${nums[lo]} > nums[mid] = ${nums[mid]}, so the drop is in the left half. The right half mid…hi is sorted and covers ${nums[mid]} to ${nums[hi]}.`);
      if (nums[mid] < target && target <= nums[hi]) {
        bars.mark(indices(mid, hi), 'compare');
        yield v.frame(17, `${nums[mid]} < ${target} ≤ ${nums[hi]}: the target fits inside the sorted right half, so it can only be there.`);
        mute(lo, mid);
        lo = mid + 1;
        show();
        vars.mark('lo', 'active');
        yield v.frame(18, `Drop the left half and mid: lo = mid + 1 = ${lo}.`, label);
      } else {
        bars.mark(indices(mid, hi), 'compare');
        yield v.frame(17, `${target} is outside ${nums[mid]}…${nums[hi]}, so it isn't in the sorted right half. If it exists, it is left of mid.`);
        mute(mid, hi);
        hi = mid - 1;
        show();
        vars.mark('hi', 'active');
        yield v.frame(20, `Drop mid and the right half: hi = mid − 1 = ${hi}.`, label);
      }
    }
    bars.pointer('mid', null);
    vars.set('mid', '–');
  }

  yield v.frame(24, `lo = ${lo} passed hi = ${hi}: no candidates are left, so ${target} is not in the array. Return −1.`, 'aha');
  return -1;
};

export default trace;
