import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const fmt = (x: number) => (x < 0 ? `(${x})` : `${x}`);
  const span = (a: number, b: number) => (a === b ? `index ${a}` : `indices ${a}..${b}`);
  let best = nums[0];
  let bestStart = 0;
  let bestEnd = 0;
  let additions = 0;
  const paint = (start: number) => {
    for (let k = 0; k < n; k++) arr.keep(k, k >= bestStart && k <= bestEnd ? 'found' : k < start ? 'muted' : null);
  };

  vars.set('best', best).set('additions', additions).mark('best', 'active');
  arr.keep(0, 'found');
  yield v.frame(3, `Any single element is a valid subarray, so best starts at nums[0] = ${best}. Now try every start, and every end after it.`);

  for (let start = 0; start < n; start++) {
    let sum = 0;
    paint(start);
    arr.pointer('start', start).pointer('end', null).range(null);
    vars.set('start', start).set('sum', sum).mark('sum', 'active');
    yield v.frame(
      5,
      start === 0
        ? 'Start at index 0 with sum = 0.'
        : `Start over at index ${start} with sum = 0. The sums from start ${start - 1} already covered these elements, plus nums[${start - 1}], but they are thrown away.`,
    );

    for (let end = start; end < n; end++) {
      const before = sum;
      sum += nums[end];
      additions++;
      arr.pointer('end', end).range(start, end).mark(end, 'active');
      vars.set('end', end).set('sum', sum).set('additions', additions).mark('additions', 'active');
      if (sum > best) {
        const previous = best;
        best = sum;
        bestStart = start;
        bestEnd = end;
        paint(start);
        arr.mark(end, 'active');
        vars.set('best', best).mark('best', 'found');
        yield v.frame(8, `sum = ${before} + ${fmt(nums[end])} = ${sum}, which beats ${previous}. The best subarray is now ${span(start, end)}.`);
      } else {
        vars.mark('best', 'compare');
        yield v.frame(8, `sum = ${before} + ${fmt(nums[end])} = ${sum}, not more than the best (${best}).`);
      }
    }
  }

  paint(0);
  arr.pointer('start', null).pointer('end', null).range(bestStart, bestEnd);
  vars.mark('best', 'found').mark('additions', 'active');
  yield v.frame(
    11,
    `All ${(n * (n + 1)) / 2} subarrays were summed with ${additions} additions. The best is ${best}, from ${span(bestStart, bestEnd)}. At n = 2·10⁵ that would be about 2·10¹⁰ additions.`,
  );
  return best;
};

export default trace;
