import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const ending = v.array('current at i  (best sum of a subarray ending at i)', nums.map(() => null));
  const vars = v.vars();
  let best = nums[0];
  let current = 0;
  let start = 0;
  let bestStart = 0;
  let bestEnd = 0;
  let labelled = false;
  let frames = 0;
  const quiet = () => frames > 1500;
  const span = (a: number, b: number) => (a === b ? `index ${a}` : `indices ${a}..${b}`);
  const paint = () => {
    for (let k = 0; k < nums.length; k++) {
      const inBest = k >= bestStart && k <= bestEnd;
      arr.keep(k, inBest ? 'found' : k < start ? 'muted' : null);
    }
  };

  vars.set('best', best).mark('best', 'active');
  arr.keep(0, 'found');
  frames++;
  yield v.frame(3, `Any single element is a valid subarray, so the answer is at least nums[0] = ${best}.`);

  vars.set('current', current).mark('current', 'active');
  frames++;
  yield v.frame(4, 'current will hold the best sum of a subarray that ends exactly at i. Nothing is collected yet, so it starts at 0.');

  for (let i = 0; i < nums.length; i++) {
    vars.set('i', i);
    if (current < 0) {
      const dropped = current;
      const oldStart = start;
      current = 0;
      start = i;
      if (!quiet()) {
        paint();
        for (let k = oldStart; k < i; k++) arr.mark(k, 'bad');
        arr.pointer('i', i).mark(i, 'active').range(i, i);
        vars.set('current', current).mark('current', 'bad');
        const label = !labelled ? 'insight' : undefined;
        labelled = true;
        frames++;
        yield v.frame(
          7,
          `The best sum ending at index ${i - 1} is ${dropped} (${span(oldStart, i - 1)}). Any subarray that starts before ${i} contains a part ending at ${i - 1}, worth at most ${dropped}. Cutting that part off always helps, so drop the run: current = 0.`,
          label,
        );
      }
    }

    const before = current;
    current += nums[i];
    if (!quiet()) {
      paint();
      arr.pointer('i', i).mark(i, 'active').range(start, i);
      ending.set(i, current).mark(i, 'active');
      if (i > 0) ending.keep(i - 1, 'done');
      vars.set('current', current).mark('current', 'active');
      let note: string;
      if (i === 0) note = `Start the first run at index 0: current = 0 + ${nums[i]} = ${current}.`;
      else if (start === i) note = `A fresh run starts at ${i}: current = 0 + ${nums[i]} = ${current}.`;
      else if (before === 0) note = `The run sums to exactly 0, so keeping it neither helps nor hurts. Extend it: current = 0 + ${nums[i]} = ${current}.`;
      else if (nums[i] < 0) note = `${nums[i]} is negative, but the run still sums to ${before} ≥ 0, and that head start is worth keeping: current = ${before} + (${nums[i]}) = ${current}.`;
      else note = `The run sums to ${before} ≥ 0, so it can only help: current = ${before} + ${nums[i]} = ${current}.`;
      frames++;
      yield v.frame(9, note);
    }

    if (current > best) {
      const previous = best;
      best = current;
      bestStart = start;
      bestEnd = i;
      if (!quiet()) {
        paint();
        arr.mark(i, 'active');
        vars.set('best', best).mark('best', 'found');
        frames++;
        yield v.frame(10, `${current} beats the best so far (${previous}). The best subarray is now ${span(bestStart, bestEnd)}.`);
      }
    } else if (!quiet()) {
      vars.mark('best', 'compare');
      frames++;
      yield v.frame(10, `${current} does not beat the best so far (${best}), so best stays.`);
    }
  }

  paint();
  arr.pointer('i', null).range(bestStart, bestEnd);
  vars.mark('best', 'found');
  yield v.frame(
    12,
    `Every index has been tried as the end of a subarray, and current was the best sum ending there each time. The overall best is ${best}, from ${span(bestStart, bestEnd)}.`,
    'aha',
  );
  return best;
};

export default trace;
