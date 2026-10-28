import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;
const p = (k: number) => (k < 0 ? `(${k})` : String(k));

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const table = v.grid(
    'product of the best block ending at i',
    [new Array<null>(n).fill(null), new Array<null>(n).fill(null)],
    { rowLabels: ['max', 'min'], colLabels: nums.map((_, i) => String(i)) },
  );
  const vars = v.vars();
  let best = nums[0];
  let curMax = nums[0];
  let curMin = nums[0];
  let maxStart = 0;
  let minStart = 0;
  let bestBlock: [number, number] = [0, 0];
  let shown = 0;
  let labelled = false;
  const step = function* (line: number, note: string, label?: string): Generator<Frame, void, void> {
    if (shown >= LIMIT) return;
    shown++;
    yield v.frame(line, note, label);
  };
  const keepBest = () => {
    for (let k = 0; k < n; k++) arr.keep(k, k >= bestBlock[0] && k <= bestBlock[1] ? 'found' : null);
  };

  table.set(0, 0, curMax).set(1, 0, curMin).mark(0, 0, 'active').mark(1, 0, 'active');
  arr.pointer('i', 0).mark(0, 'active');
  keepBest();
  vars.set('curMax', curMax).set('curMin', curMin).set('best', best);
  yield* step(5, `The only block ending at index 0 is [${nums[0]}], so the largest and the smallest product ending there are both ${nums[0]}.`);

  for (let i = 1; i < n; i++) {
    const x = nums[i];
    const a = curMax * x || 0;
    const b = curMin * x || 0;
    arr.pointer('i', i).mark(i, 'active');
    table.mark(0, i - 1, 'compare').mark(1, i - 1, 'compare');
    vars.set('x', x).set('a', a).set('b', b).mark('a', 'active').mark('b', 'active');
    yield* step(9, `A block ending at ${i} either starts fresh at x = ${x} or extends a block ending at ${i - 1}: a = curMax·x = ${curMax}·${p(x)} = ${a}, b = curMin·x = ${curMin}·${p(x)} = ${b}.`);

    const newMax = Math.max(x, Math.max(a, b));
    const newMin = Math.min(x, Math.min(a, b));
    const fromMin = x < 0 && newMax === b && b > a && b > x;
    const nextMaxStart = x === 0 || (newMax === x && x > a && x > b) ? i : newMax === a ? maxStart : minStart;
    const nextMinStart = x === 0 || (newMin === x && x < a && x < b) ? i : newMin === a ? maxStart : minStart;
    curMax = newMax;
    curMin = newMin;
    maxStart = nextMaxStart;
    minStart = nextMinStart;
    table.set(0, i, curMax).set(1, i, curMin).mark(0, i, 'active').mark(1, i, 'active');
    if (fromMin) table.mark(1, i - 1, 'compare');
    arr.range(maxStart, i).mark(i, 'active');
    vars.set('curMax', curMax).set('curMin', curMin).mark('curMax', 'active').mark('curMin', 'active');
    const formula = `curMax = max(${x}, ${a}, ${b}) = ${curMax}, curMin = min(${x}, ${a}, ${b}) = ${curMin}.`;
    let why: string;
    if (x === 0) why = ' A 0 wipes out every product through it, so the next element effectively starts over.';
    else if (fromMin) why = ` x is negative, so the order flips: the smallest product so far times ${x} becomes the largest. That's why curMin is tracked.`;
    else if (curMax === x && x > a && x > b) why = ` Starting fresh at ${x} beats extending anything.`;
    else if (x < 0) why = ' A negative x swaps the roles of the largest and the smallest product.';
    else why = ' A positive x keeps the order: the largest stays largest.';
    const insight: boolean = !labelled && fromMin;
    labelled ||= insight;
    yield* step(11, formula + why, insight ? 'insight' : undefined);

    if (curMax > best) {
      best = curMax;
      bestBlock = [maxStart, i];
      keepBest();
      vars.set('best', best).mark('best', 'found');
      yield* step(12, `curMax = ${curMax} is a new best, from the block nums[${maxStart}..${i}].`);
    } else {
      vars.mark('best', 'compare');
      yield* step(12, `curMax = ${curMax} doesn't beat best = ${best}, so best stays.`);
    }
  }

  if (shown >= LIMIT) v.frame(null, '');
  arr.pointer('i', null).range(bestBlock[0], bestBlock[1]);
  vars.mark('best', 'found');
  yield v.frame(14, `The largest product of any block is ${best}, from nums[${bestBlock[0]}..${bestBlock[1]}].`);
  return best;
};

export default trace;
