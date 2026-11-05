import type { TraceFn } from '@viz';

const FRAME_BUDGET = 1500;
const p = (k: number) => (k < 0 ? `(${k})` : String(k));

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const span = (a: number, b: number) => (a === b ? `nums[${a}]` : `nums[${a}..${b}]`);
  let best = nums[0];
  let bestStart = 0;
  let bestEnd = 0;
  let multiplications = 0;
  let wasted = 0;
  let budget = FRAME_BUDGET;
  const live = () => budget-- > 0;
  const paint = (start: number) => {
    for (let k = 0; k < n; k++) arr.keep(k, k >= bestStart && k <= bestEnd ? 'found' : k < start ? 'muted' : null);
  };

  vars.set('best', best).set('multiplications', 0).set('wasted on a 0', 0).mark('best', 'active');
  arr.keep(0, 'found');
  yield v.frame(3, `Any single element is a valid block, so best starts at nums[0] = ${best}. Now try every start, and every end after it.`);

  for (let start = 0; start < n; start++) {
    let product = 1;
    let zeroAt = -1;
    vars.set('start', start).set('product', product);
    if (live()) {
      paint(start);
      arr.pointer('start', start).pointer('end', null).range(null);
      vars.mark('product', 'active');
      yield v.frame(
        5,
        start === 0
          ? 'Start at index 0 with product = 1.'
          : `Start over at index ${start} with product = 1. Start ${start - 1} already multiplied all of these elements, but its products are thrown away.`,
      );
    }

    for (let end = start; end < n; end++) {
      const before = product;
      product = Math.imul(product, nums[end]);
      multiplications++;
      const stuck = before === 0;
      if (stuck) wasted++;
      vars.set('end', end).set('product', product).set('multiplications', multiplications).set('wasted on a 0', wasted);
      const improved = product > best;
      const previous = best;
      if (improved) {
        best = product;
        bestStart = start;
        bestEnd = end;
        vars.set('best', best);
      }
      if (!live()) {
        if (product === 0 && zeroAt < 0) zeroAt = end;
        continue;
      }
      paint(start);
      arr.pointer('end', end).range(start, end).mark(end, stuck ? 'bad' : 'active');
      vars.mark('multiplications', 'active');
      if (stuck) vars.mark('wasted on a 0', 'bad');
      const step = `product = ${before}·${p(nums[end])} = ${product}`;
      let note: string;
      if (stuck) {
        note = `${step}. The 0 at index ${zeroAt} is inside every longer block from start ${start}, so this multiplication can't change anything, but the loop runs to the end anyway.`;
      } else if (improved) {
        vars.mark('best', 'found');
        note = `${step}, which beats ${previous}. The best block is now ${span(start, end)}.`;
      } else if (product === 0) {
        vars.mark('best', 'compare');
        note = `${step}: a 0 wipes out the product. ${product} is not more than the best (${best}).`;
      } else {
        vars.mark('best', 'compare');
        note = `${step}, not more than the best (${best}).`;
      }
      if (product === 0 && zeroAt < 0) zeroAt = end;
      yield v.frame(8, note);
    }
  }

  paint(0);
  arr.pointer('start', null).pointer('end', null).range(bestStart, bestEnd);
  vars.mark('best', 'found').mark('multiplications', 'active');
  const skipped = budget < 0 ? 'The animation skipped the later blocks, which follow the same pattern. ' : '';
  yield v.frame(
    11,
    `${skipped}All ${(n * (n + 1)) / 2} blocks were multiplied out with ${multiplications} multiplications. The largest product is ${best}, from ${span(bestStart, bestEnd)}. At n = 2·10⁵ that would be about 2·10¹⁰ multiplications.`,
  );
  return best;
};

export default trace;
