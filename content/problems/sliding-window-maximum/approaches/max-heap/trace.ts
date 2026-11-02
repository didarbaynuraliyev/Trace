import type { Frame, TraceFn, Viz } from '@viz';

interface Entry {
  val: number;
  idx: number;
}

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

const cmp = (a: Entry, b: Entry) => b.val - a.val;

function offer(heap: Entry[], x: Entry) {
  let i = heap.length;
  heap.push(x);
  while (i > 0) {
    const p = (i - 1) >>> 1;
    if (cmp(x, heap[p]) >= 0) break;
    heap[i] = heap[p];
    i = p;
  }
  heap[i] = x;
}

function poll(heap: Entry[]): Entry {
  const top = heap[0];
  const x = heap.pop()!;
  const size = heap.length;
  if (size === 0) return top;
  let i = 0;
  const half = size >>> 1;
  while (i < half) {
    let c = 2 * i + 1;
    const r = c + 1;
    if (r < size && cmp(heap[c], heap[r]) > 0) c = r;
    if (cmp(x, heap[c]) <= 0) break;
    heap[i] = heap[c];
    i = c;
  }
  heap[i] = x;
  return top;
}

function* run({ nums, k }: { nums: number[]; k: number }, v: Viz): Generator<Frame, number[], void> {
  const windows = nums.length - k + 1;
  const arr = v.array('nums', nums);
  const out = v.array('result', new Array<number | null>(windows).fill(null));
  const vars = v.vars();
  const tree = v.tree('max-heap  (val@idx, stale entries evicted lazily)');
  const heap: Entry[] = [];
  const result: number[] = [];
  const sync = () => tree.setLevelOrder(heap.map((e) => `${e.val}@${e.idx}`));

  vars.set('k', k).set('heap size', 0);
  yield v.frame(4, 'Push each (value, index) into a max-heap and lazily pop expired indices only when they reach the root.');

  for (let right = 0; right < nums.length; right++) {
    offer(heap, { val: nums[right], idx: right });
    const ids = sync();
    const pos = heap.findIndex((e) => e.idx === right);
    if (pos >= 0) tree.mark(ids[pos], 'active');
    arr.pointer('right', right).range(Math.max(0, right - k + 1), right).mark(right, 'active');
    vars.set('heap size', heap.length).mark('heap size', heap.length > k ? 'bad' : 'active');
    yield v.frame(
      6,
      `Offer ${nums[right]}@${right} (O(log n) sift; heap holds ${heap.length} item${heap.length === 1 ? '' : 's'}${heap.length > k ? `, including ${heap.length - k} stale` : ''}).`,
    );

    while (heap[0].idx <= right - k) {
      const stale = heap[0];
      const curIds = sync();
      tree.mark(curIds[0], 'bad');
      arr.mark(stale.idx, 'bad');
      yield v.frame(7, `Root ${stale.val}@${stale.idx} has index ≤ ${right - k} (outside window), so poll it.`);
      poll(heap);
      sync();
      vars.set('heap size', heap.length);
    }

    if (right >= k - 1) {
      const slot = right - k + 1;
      const best = heap[0].val;
      result.push(best);
      const curIds = sync();
      tree.mark(curIds[0], 'found');
      out.set(slot, best).keep(slot, 'found');
      arr.mark(heap[0].idx, 'found');
      yield v.frame(11, `Root ${heap[0].val}@${heap[0].idx} is inside [${slot}, ${right}] → result[${slot}] = ${best}.`);
    }
  }

  arr.pointer('right', null).range(null);
  yield v.frame(14, `Done: [${result.join(', ')}]. On an increasing array, stale items stay buried until O(n) heap size.`, 'aha');
  return result;
}

const trace: TraceFn<{ nums: number[]; k: number }> = (input, v) => capped(run(input, v));

export default trace;
