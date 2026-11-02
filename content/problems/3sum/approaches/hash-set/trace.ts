import type { Frame, TraceFn, Viz } from '@viz';

const LIMIT = 1500;

function* capped<R>(steps: Generator<Frame, R, void>): Generator<Frame, R, void> {
  let shown = 0;
  let last: Frame | null = null;
  for (;;) {
    const step = steps.next();
    if (step.done) {
      if (last) yield last;
      return step.value;
    }
    if (shown < LIMIT) {
      shown++;
      yield step.value;
    } else {
      last = step.value;
    }
  }
}

function* run({ nums }: { nums: number[] }, v: Viz): Generator<Frame, number[][], void> {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const seen = v.set('seen  (values for current i)');
  const list = v.queue('triplets');
  const triplets: number[][] = [];

  yield v.frame(3, 'Sort first so duplicate starting values sit together and positive starters can stop early.');
  nums.sort((a, b) => a - b);
  nums.forEach((x, k) => arr.set(k, x));
  yield v.frame(4, 'Sorted. For each fixed nums[i], scan j rightward with a fresh HashSet seen to find pairs adding to −nums[i].');

  for (let i = 0; i < nums.length - 2; i++) {
    arr.pointer('i', i).pointer('j', null).range(null);
    seen.clear();
    if (nums[i] > 0) {
      for (let k = i; k < nums.length; k++) arr.keep(k, 'muted');
      arr.mark(i, 'active');
      yield v.frame(7, `nums[i] = ${nums[i]} > 0, and everything right of it is ≥ ${nums[i]}, so stop.`);
      break;
    }
    if (i > 0 && nums[i] === nums[i - 1]) {
      arr.keep(i, 'muted').mark(i, 'active');
      yield v.frame(10, `nums[i] = ${nums[i]} repeats nums[${i - 1}], so skip it.`);
      continue;
    }

    arr.mark(i, 'active').range(i + 1, nums.length - 1);
    yield v.frame(12, `Fix nums[i] = ${nums[i]} and allocate a new HashSet seen for suffix ${i + 1}..${nums.length - 1}.`);

    for (let j = i + 1; j < nums.length; j++) {
      const need = -nums[i] - nums[j] || 0;
      arr.pointer('j', j).mark(i, 'active').mark(j, 'compare');
      vars.set('need', need).mark('need', 'active');

      if (seen.has(need)) {
        const triplet = [nums[i], need, nums[j]];
        triplets.push(triplet);
        list.push(triplet).mark(list.length - 1, 'found');
        seen.mark(need, 'found');
        arr.mark([i, j], 'found');
        yield v.frame(16, `need = ${need} is in seen → record [${triplet.join(', ')}].`);

        while (j + 1 < nums.length && nums[j + 1] === nums[j]) {
          j++;
          arr.pointer('j', j).mark(j, 'muted').mark(i, 'active');
          yield v.frame(18, `nums[${j}] = ${nums[j]} matches the value just paired, so advance j to avoid repeating [${triplet.join(', ')}].`);
        }
      } else {
        yield v.frame(15, `need = −(${nums[i]}) − (${nums[j]}) = ${need} is not in seen yet.`);
      }

      seen.add(nums[j]).mark(nums[j], 'active');
      yield v.frame(21, `Add ${nums[j]} to seen (${seen.size} value${seen.size === 1 ? '' : 's'} buffered for this i).`);
    }
    arr.keep(i, 'done');
  }

  arr.pointer('i', null).pointer('j', null).range(null);
  seen.clear();
  yield v.frame(
    24,
    triplets.length === 0
      ? 'Done: no triplets sum to 0.'
      : `Done: ${triplets.length} distinct triplet${triplets.length === 1 ? '' : 's'} found, allocating a new HashSet on every outer step.`,
    'aha',
  );
  return triplets;
}

const trace: TraceFn<{ nums: number[] }> = (input, v) => capped(run(input, v));

export default trace;
