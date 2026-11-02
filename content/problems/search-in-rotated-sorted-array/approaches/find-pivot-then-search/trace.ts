import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const n = nums.length;
  const bars = v.array('nums', nums, { style: 'bars' });
  const vars = v.vars();

  let lo = 0;
  let hi = n - 1;
  let probes = 0;
  const show = () => {
    bars.pointer('lo', lo < n ? lo : null).pointer('hi', hi >= 0 ? hi : null);
    if (lo <= hi) bars.range(lo, hi);
    else bars.range(null);
    vars.set('lo', lo).set('hi', hi);
  };

  vars.set('target', target).set('probes', 0);
  show();
  yield v.frame(5, `Pass 1: binary search for pivot (the index of the minimum element, where the second sorted run starts).`);

  while (lo < hi) {
    probes++;
    const mid = lo + Math.floor((hi - lo) / 2);
    bars.pointer('mid', mid).mark(mid, 'active').mark(hi, 'compare');
    vars.set('mid', mid).set('probes', probes).mark('mid', 'active');
    if (nums[mid] > nums[hi]) {
      lo = mid + 1;
      show();
      yield v.frame(9, `nums[${mid}] = ${nums[mid]} > nums[${hi}] = ${nums[hi]}: drop is right of mid → lo = ${lo}.`);
    } else {
      hi = mid;
      show();
      yield v.frame(11, `nums[${mid}] = ${nums[mid]} < nums[${hi}]: minimum is at or left of mid → hi = ${hi}.`);
    }
  }

  const pivot = lo;
  bars.pointer('mid', null).mark(pivot, 'compare');
  vars.set('pivot', pivot).mark('pivot', 'active');

  if (pivot === 0) {
    lo = 0;
    hi = n - 1;
    show();
    yield v.frame(16, `pivot = 0 (unrotated). Pass 2: binary search the whole sorted array [0..${n - 1}] for ${target}.`);
  } else if (target >= nums[0]) {
    lo = 0;
    hi = pivot - 1;
    for (let k = pivot; k < n; k++) bars.keep(k, 'muted');
    show();
    yield v.frame(
      19,
      `pivot = ${pivot} (min = ${nums[pivot]}). Since ${target} ≥ nums[0] = ${nums[0]}, Pass 2 searches the left run [0..${pivot - 1}].`,
    );
  } else {
    lo = pivot;
    hi = n - 1;
    for (let k = 0; k < pivot; k++) bars.keep(k, 'muted');
    show();
    yield v.frame(
      22,
      `pivot = ${pivot} (min = ${nums[pivot]}). Since ${target} < nums[0] = ${nums[0]}, Pass 2 searches the right run [${pivot}..${n - 1}].`,
    );
  }

  while (lo <= hi) {
    probes++;
    const mid = lo + Math.floor((hi - lo) / 2);
    bars.pointer('mid', mid).mark(mid, 'active');
    vars.set('mid', mid).set('probes', probes).mark('mid', 'active');
    if (nums[mid] === target) {
      bars.keep(mid, 'found');
      yield v.frame(27, `nums[${mid}] = ${target}: found after ${probes} total probes across the two binary searches. Return ${mid}.`, 'aha');
      return mid;
    }
    if (nums[mid] < target) {
      for (let k = lo; k <= mid; k++) bars.keep(k, 'muted');
      lo = mid + 1;
      show();
      yield v.frame(30, `nums[${mid}] = ${nums[mid]} < ${target}: lo = ${lo}.`);
    } else {
      for (let k = mid; k <= hi; k++) bars.keep(k, 'muted');
      hi = mid - 1;
      show();
      yield v.frame(32, `nums[${mid}] = ${nums[mid]} > ${target}: hi = ${hi}.`);
    }
  }

  bars.pointer('mid', null);
  yield v.frame(35, `Pass 2 finished (${probes} total probes): ${target} is not in the chosen sorted run. Return −1.`, 'aha');
  return -1;
};

export default trace;
