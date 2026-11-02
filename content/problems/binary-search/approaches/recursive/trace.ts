import type { Frame, TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const stack = v.stack('call stack');

  const mute = (from: number, to: number) => {
    for (let k = from; k <= to; k++) arr.keep(k, 'muted');
  };

  vars.set('target', target).set('depth', 0);
  yield v.frame(3, `Call searchRange(0, ${nums.length - 1}), pushing one stack frame per recursive step.`);

  function* searchRange(lo: number, hi: number): Generator<Frame, number, void> {
    stack.push(`searchRange(${lo}, ${hi})`).mark(stack.length - 1, 'active');
    vars.set('lo', lo).set('hi', hi).set('depth', stack.length);

    if (lo > hi) {
      arr.pointer('lo', null).pointer('hi', null).pointer('mid', null).range(null);
      stack.mark(stack.length - 1, 'bad');
      yield v.frame(8, `lo = ${lo} > hi = ${hi}: empty range at stack depth ${stack.length}. Return −1.`, 'aha');
      stack.pop();
      return -1;
    }

    arr.pointer('lo', lo).pointer('hi', hi).range(lo, hi);
    const mid = lo + Math.floor((hi - lo) / 2);
    arr.pointer('mid', mid).mark(mid, 'active');
    vars.set('mid', mid).set('nums[mid]', nums[mid]).mark('mid', 'active');
    yield v.frame(10, `Depth ${stack.length}: probe mid = ${lo} + (${hi} − ${lo}) / 2 = ${mid} (nums[${mid}] = ${nums[mid]}).`);

    if (nums[mid] === target) {
      arr.keep(mid, 'found');
      vars.mark('nums[mid]', 'found');
      yield v.frame(12, `nums[${mid}] = ${target}: found at stack depth ${stack.length}. Return ${mid} up the call chain.`, 'aha');
      stack.pop();
      return mid;
    }

    if (nums[mid] < target) {
      mute(lo, mid);
      arr.mark(mid, 'compare');
      yield v.frame(15, `nums[${mid}] = ${nums[mid]} < ${target}: recurse on [${mid + 1}, ${hi}], adding another call frame.`);
      const res = yield* searchRange(mid + 1, hi);
      stack.pop();
      return res;
    }

    mute(mid, hi);
    arr.mark(mid, 'compare');
    yield v.frame(17, `nums[${mid}] = ${nums[mid]} > ${target}: recurse on [${lo}, ${mid - 1}], adding another call frame.`);
    const res = yield* searchRange(lo, mid - 1);
    stack.pop();
    return res;
  }

  return yield* searchRange(0, nums.length - 1);
};

export default trace;
