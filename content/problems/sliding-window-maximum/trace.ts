import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const windows = nums.length - k + 1;
  const arr = v.array('nums', nums);
  const out = v.array('result', new Array<number | null>(windows).fill(null));
  const vars = v.vars();
  const deque = v.queue('deque  (indices, values decreasing front → back)');
  const dq: number[] = [];
  const result: number[] = [];
  const values = () => dq.map((i) => nums[i]);
  let labelled = false;

  vars.set('k', k).set('deque values', values());
  yield v.frame(
    4,
    `There are ${windows} windows of size ${k}, one result slot each. The deque will keep only the indices that could still be some window's maximum.`,
  );

  for (let right = 0; right < nums.length; right++) {
    vars.set('right', right);
    arr.pointer('right', right).range(Math.max(0, right - k + 1), right);

    while (dq.length > 0 && nums[dq[dq.length - 1]] <= nums[right]) {
      const back = dq[dq.length - 1];
      arr.mark(back, 'compare').mark(right, 'active');
      deque.mark(dq.length - 1, 'compare');
      yield v.frame(
        6,
        `nums[${back}] = ${nums[back]} ≤ ${nums[right]}. Index ${back} is older and no larger, so as long as ${nums[right]} is in the window, ${nums[back]} can never be the maximum.`,
      );
      dq.pop();
      deque.popBack();
      arr.keep(back, 'muted').mark(right, 'active');
      vars.set('deque values', values());
      const label = labelled ? undefined : 'insight';
      labelled = true;
      yield v.frame(7, `Pop index ${back} from the back. It will never be needed again.`, label);
    }

    if (dq.length > 0) {
      const back = dq[dq.length - 1];
      arr.mark(back, 'compare').mark(right, 'active');
      deque.mark(dq.length - 1, 'compare');
      yield v.frame(
        6,
        `nums[${back}] = ${nums[back]} > ${nums[right]}, so stop popping. ${nums[back]} wins for now, but ${nums[right]} must stay: it may become the maximum after ${nums[back]} leaves.`,
      );
    }

    dq.push(right);
    deque.push(right).mark(dq.length - 1, 'active');
    arr.mark(right, 'active');
    vars.set('deque values', values());
    yield v.frame(
      9,
      dq.length === 1
        ? `Push index ${right}. It's the only candidate, so ${nums[right]} sits at the front.`
        : `Push index ${right}. The deque values still decrease from front to back: ${values().join(' > ')}.`,
    );

    if (dq[0] <= right - k) {
      const front = dq[0];
      arr.mark(front, 'bad');
      deque.mark(0, 'bad');
      yield v.frame(10, `The front index ${front} is ≤ ${right} − ${k} = ${right - k}, so it has slid out of the window.`);
      dq.shift();
      deque.shift();
      arr.keep(front, 'done');
      deque.mark(0, 'active');
      vars.set('deque values', values());
      yield v.frame(11, `Pop it from the front. Index ${dq[0]} (value ${nums[dq[0]]}) is the new front.`);
    }

    if (right >= k - 1) {
      const slot = right - k + 1;
      const best = nums[dq[0]];
      result.push(best);
      out.set(slot, best).mark(slot, 'found');
      arr.mark(dq[0], 'found');
      deque.mark(0, 'found');
      yield v.frame(
        14,
        `The window [${slot}, ${right}] is full. Its maximum is the value at the deque's front: nums[${dq[0]}] = ${best}.`,
      );
    }
  }

  arr.pointer('right', null).range(null);
  for (let i = 0; i < windows; i++) out.keep(i, 'found');
  yield v.frame(17, `Every window has its maximum: [${result.join(', ')}].`);
  return result;
};

export default trace;
