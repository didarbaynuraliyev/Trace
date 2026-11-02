import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length - 1;
  const arr = v.array('nums', nums);
  const range = v.array(
    'candidate values 1..n',
    Array.from({ length: Math.min(n, 30) }, (_, i) => i + 1),
  );
  const showRange = n <= 30;
  const vars = v.vars();

  let lo = 1;
  let hi = n;
  let passes = 0;
  let checks = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  if (showRange) range.pointer('lo', lo - 1).pointer('hi', hi - 1).range(lo - 1, hi - 1);
  vars.set('lo', lo).set('hi', hi).set('passes', 0).set('checks', 0);
  yield* emit(
    4,
    `Pigeonhole binary search on values [1..${n}]: if more than mid entries in nums are ≤ mid, the duplicate is ≤ mid`,
  );

  while (lo < hi) {
    passes++;
    const mid = lo + Math.trunc((hi - lo) / 2);
    if (showRange) {
      range.pointer('lo', lo - 1).pointer('mid', mid - 1).pointer('hi', hi - 1).range(lo - 1, hi - 1);
      range.mark(mid - 1, 'active');
    }
    vars.set('mid', mid).set('passes', passes).mark('mid', 'active');
    yield* emit(6, `Pass ${passes}: test mid = ${mid} by counting how many elements in nums are ≤ ${mid}`);

    let count = 0;
    for (let i = 0; i < nums.length; i++) {
      checks++;
      if (nums[i] <= mid) {
        count++;
        arr.mark(i, 'active');
      } else {
        arr.mark(i, 'muted');
      }
    }
    vars.set('count ≤ mid', count).set('checks', checks).mark('count ≤ mid', 'active').mark('checks', 'bad');
    yield* emit(
      9,
      `Full scan of nums found ${count} element${count === 1 ? '' : 's'} ≤ ${mid} (${checks} total element checks)`,
    );

    if (count > mid) {
      if (showRange) {
        for (let x = mid + 1; x <= hi; x++) range.keep(x - 1, 'muted');
      }
      hi = mid;
      vars.set('hi', hi).mark('hi', 'active');
      yield* emit(14, `count (${count}) > ${mid}: too many values pack into 1..${mid}, so hi = ${mid}`);
    } else {
      if (showRange) {
        for (let x = lo; x <= mid; x++) range.keep(x - 1, 'muted');
      }
      lo = mid + 1;
      vars.set('lo', lo).mark('lo', 'active');
      yield* emit(16, `count (${count}) ≤ ${mid}: 1..${mid} has no surplus, so the duplicate lies above ${mid} → lo = ${lo}`);
    }
  }

  if (showRange) {
    range.pointer('mid', null).pointer('lo', lo - 1).pointer('hi', hi - 1).range(null).keep(lo - 1, 'found');
  }
  const matches = nums.map((x, i) => (x === lo ? i : -1)).filter((i) => i >= 0);
  arr.keep(matches, 'found');
  yield v.frame(
    19,
    `lo == hi == ${lo}: return ${lo} (obeyed both rules, scanning nums ${passes} times = ${checks} checks)`,
  );
  return lo;
};

export default trace;
