import type { TraceFn } from '@viz';

const fmt = (x: number) => (x < 0 ? `(${x})` : `${x}`);
const block = (s: number, e: number) => (s === e ? `nums[${s}]` : `nums[${s}..${e}]`);

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  let count = 0;
  let additions = 0;
  vars.set('k', k).set('count', count).set('additions', additions);
  yield v.frame(3, `Try every start, extend the end one step at a time with a running sum, and count every block whose sum is ${k}.`);

  for (let start = 0; start < n; start++) {
    let sum = 0;
    if (start > 0) arr.keep(start - 1, 'muted');
    arr.pointer('start', start).pointer('end', null).range(null);
    vars.set('start', start).set('sum', sum).mark('sum', 'active');
    yield v.frame(
      5,
      start === 0
        ? 'Start at index 0 with sum = 0.'
        : `Start over at index ${start} with sum = 0. Every number from here on was already added for start ${start - 1}, and now it gets added again.`,
    );

    for (let end = start; end < n; end++) {
      const before = sum;
      sum += nums[end];
      additions++;
      arr.pointer('end', end).range(start, end).mark(end, 'active');
      vars.set('end', end).set('sum', sum).set('additions', additions).mark('additions', 'active');
      if (sum === k) {
        count++;
        vars.set('count', count).mark('count', 'found');
        yield v.frame(9, `sum = ${before} + ${fmt(nums[end])} = ${sum}, which is k, so ${block(start, end)} counts. count = ${count}.`);
      } else {
        vars.mark('sum', 'compare');
        yield v.frame(8, `sum = ${before} + ${fmt(nums[end])} = ${sum}, not ${k}.`);
      }
    }
  }

  for (let x = 0; x < n; x++) arr.keep(x, null);
  arr.pointer('start', null).pointer('end', null).range(null);
  vars.mark('count', 'found').mark('additions', 'active');
  yield v.frame(
    13,
    `All ${(n * (n + 1)) / 2} blocks were summed with ${additions} additions, and ${count} of them sum to ${k}. At n = 2·10⁵ that would be about 2·10¹⁰ additions.`,
  );
  return count;
};

export default trace;
