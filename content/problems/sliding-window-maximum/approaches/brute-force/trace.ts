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

function* run({ nums, k }: { nums: number[]; k: number }, v: Viz): Generator<Frame, number[], void> {
  const windows = nums.length - k + 1;
  const arr = v.array('nums', nums);
  const out = v.array('result', new Array<number | null>(windows).fill(null));
  const vars = v.vars();
  const result: number[] = [];
  let reads = 0;

  vars.set('k', k).set('reads', 0);
  yield v.frame(3, `Scan all ${k} elements from scratch inside each of the ${windows} windows.`);

  for (let left = 0; left <= nums.length - k; left++) {
    let max = nums[left];
    reads++;
    arr.pointer('left', left).pointer('i', left).range(left, left + k - 1).mark(left, 'active');
    vars.set('max', max).set('reads', reads).mark('reads', 'active');
    yield v.frame(5, `Window [${left}, ${left + k - 1}]: start max = nums[${left}] = ${max}.`);

    for (let i = left + 1; i < left + k; i++) {
      reads++;
      const raised = nums[i] > max;
      max = Math.max(max, nums[i]);
      arr.pointer('i', i).mark(i, left > 0 ? 'bad' : raised ? 'active' : 'compare');
      vars.set('max', max).set('reads', reads).mark('reads', 'active');
      yield v.frame(
        7,
        left > 0 && i < left + k - 1
          ? `Re-read nums[${i}] = ${nums[i]} (already inspected in the previous window) → max = ${max}.`
          : `Check nums[${i}] = ${nums[i]} → max = ${max}.`,
      );
    }

    result.push(max);
    out.set(left, max).keep(left, 'found');
    arr.pointer('i', null);
    yield v.frame(9, `Record result[${left}] = ${max}.`);
  }

  arr.pointer('left', null).range(null);
  vars.mark('reads', 'active');
  yield v.frame(11, `Done after ${reads} element reads (${windows} × ${k}); monotonic deque visits each element once.`, 'aha');
  return result;
}

const trace: TraceFn<{ nums: number[]; k: number }> = (input, v) => capped(run(input, v));

export default trace;
