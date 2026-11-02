import type { Frame, TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const calls = v.stack('call stack');
  const solved = v.map('solved blocks  (lo..hi → best sum inside)');
  const spans = new Map<string, [number, number]>();
  const fmt = (x: number) => (x < 0 ? `(${x})` : `${x}`);
  const block = (lo: number, hi: number) => `${lo}..${hi}`;
  const span = (a: number, b: number) => (a === b ? `index ${a}` : `indices ${a}..${b}`);
  const none = '—';
  let additions = 0;

  const focus = (lo: number, hi: number, mid: number | null) => {
    for (let k = 0; k < n; k++) arr.keep(k, k < lo || k > hi ? 'muted' : null);
    arr.range(lo, hi).pointer('mid', mid);
    calls.mark(calls.length - 1, 'active');
  };
  const reset = (lo: number, hi: number) => {
    vars.set('lo', lo).set('hi', hi).set('mid', none).set('leftBest', none).set('rightBest', none);
    vars.set('leftReach', none).set('rightReach', none);
  };

  function* maxIn(lo: number, hi: number): Generator<Frame, number, void> {
    calls.push(`maxIn(${lo}, ${hi})`);
    reset(lo, hi);
    if (lo === hi) {
      focus(lo, hi, null);
      arr.mark(lo, 'active');
      solved.set(block(lo, hi), nums[lo]).mark(block(lo, hi), 'found');
      spans.set(block(lo, hi), [lo, lo]);
      yield v.frame(8, `A block of one element: its only subarray is nums[${lo}] = ${nums[lo]}.`);
      calls.pop();
      return nums[lo];
    }

    const mid = Math.floor((lo + hi) / 2);
    focus(lo, hi, mid);
    vars.set('mid', mid).mark('mid', 'active');
    yield v.frame(
      10,
      `Split ${block(lo, hi)} at mid = ${mid}. The best subarray here lies entirely in ${block(lo, mid)}, entirely in ${block(mid + 1, hi)}, or crosses the middle.`,
    );

    const leftBest = yield* maxIn(lo, mid);
    const rightBest = yield* maxIn(mid + 1, hi);

    let sum = 0;
    let leftReach = -Infinity;
    let leftFrom = mid;
    const leftSums: number[] = [];
    for (let i = mid; i >= lo; i--) {
      sum += nums[i];
      additions++;
      leftSums.push(sum);
      if (sum > leftReach) {
        leftReach = sum;
        leftFrom = i;
      }
    }
    reset(lo, hi);
    focus(lo, hi, mid);
    for (let k = lo; k <= mid; k++) arr.mark(k, k >= leftFrom ? 'found' : 'compare');
    vars.set('mid', mid).set('leftBest', leftBest).set('rightBest', rightBest).set('leftReach', leftReach).mark('leftReach', 'found');
    vars.set('crossing additions', additions);
    solved.mark(block(lo, mid), 'compare').mark(block(mid + 1, hi), 'compare');
    yield v.frame(
      17,
      `Both halves are solved: ${leftBest} on the left, ${rightBest} on the right. A crossing subarray must contain nums[${mid}], so walk left from it: sums ${leftSums.join(', ')}. The best reach is ${leftReach}, from ${span(leftFrom, mid)}.`,
    );

    sum = 0;
    let rightReach = -Infinity;
    let rightTo = mid + 1;
    const rightSums: number[] = [];
    for (let i = mid + 1; i <= hi; i++) {
      sum += nums[i];
      additions++;
      rightSums.push(sum);
      if (sum > rightReach) {
        rightReach = sum;
        rightTo = i;
      }
    }
    focus(lo, hi, mid);
    for (let k = leftFrom; k <= mid; k++) arr.mark(k, 'found');
    for (let k = mid + 1; k <= hi; k++) arr.mark(k, k <= rightTo ? 'found' : 'compare');
    vars.set('rightReach', rightReach).set('crossing additions', additions).mark('rightReach', 'found');
    yield v.frame(
      23,
      `It must also contain nums[${mid + 1}], so walk right from it: sums ${rightSums.join(', ')}. The best reach is ${rightReach}, from ${span(mid + 1, rightTo)}.`,
    );

    const cross = leftReach + rightReach;
    const halves = Math.max(leftBest, rightBest);
    const result = Math.max(halves, cross);
    let resultSpan = leftBest >= rightBest ? (spans.get(block(lo, mid)) as [number, number]) : (spans.get(block(mid + 1, hi)) as [number, number]);
    if (cross > halves) resultSpan = [leftFrom, rightTo];
    solved.delete(block(lo, mid)).delete(block(mid + 1, hi));
    solved.set(block(lo, hi), result).mark(block(lo, hi), 'found');
    spans.set(block(lo, hi), resultSpan);
    focus(lo, hi, mid);
    for (let k = resultSpan[0]; k <= resultSpan[1]; k++) arr.mark(k, 'found');
    const winner =
      cross > halves
        ? `the crossing subarray wins (${span(resultSpan[0], resultSpan[1])})`
        : `the ${leftBest >= rightBest ? 'left' : 'right'} half wins`;
    yield v.frame(
      25,
      `Best of ${block(lo, hi)} = max(${leftBest}, ${rightBest}, ${leftReach} + ${fmt(rightReach)} = ${cross}) = ${result}: ${winner}.`,
    );
    calls.pop();
    return result;
  }

  vars.set('crossing additions', additions);
  yield v.frame(3, `Solve the whole array as one block, 0..${n - 1}: split it in half, solve each half the same way, then handle subarrays that cross the middle.`);
  const best = yield* maxIn(0, n - 1);

  const [s, e] = spans.get(block(0, n - 1)) as [number, number];
  for (let k = 0; k < n; k++) arr.keep(k, k >= s && k <= e ? 'found' : null);
  arr.range(s, e).pointer('mid', null);
  vars.set('crossing additions', additions).mark('crossing additions', 'active');
  yield v.frame(
    3,
    `The whole array's best is ${best}, from ${span(s, e)}. The crossing walks added ${additions} numbers: about n per level of splitting, over log n levels. Kadane needs just ${n}.`,
  );
  return best;
};

export default trace;
