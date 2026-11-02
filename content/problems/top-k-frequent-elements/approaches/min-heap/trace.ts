import type { TraceFn } from '@viz';

const times = (c: number) => `${c} time${c === 1 ? '' : 's'}`;

function offer(heap: number[], x: number, key: (value: number) => number): number {
  let at = heap.length;
  heap.push(x);
  while (at > 0) {
    const parent = (at - 1) >>> 1;
    if (key(x) >= key(heap[parent])) break;
    heap[at] = heap[parent];
    at = parent;
  }
  heap[at] = x;
  return at;
}

function poll(heap: number[], key: (value: number) => number): number {
  const top = heap[0];
  const x = heap.pop() as number;
  const n = heap.length;
  if (n === 0) return top;
  let at = 0;
  while (at < n >>> 1) {
    let child = 2 * at + 1;
    if (child + 1 < n && key(heap[child]) > key(heap[child + 1])) child++;
    if (key(x) <= key(heap[child])) break;
    heap[at] = heap[child];
    at = child;
  }
  heap[at] = x;
  return top;
}

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const count = v.map('count  (value → times seen)');
  vars.set('k', k);
  yield v.frame(
    3,
    k === 1
      ? 'Count every value, then keep only the single best candidate in a heap while scanning the counts.'
      : `Count every value, then keep only the ${k} best candidates in a heap while scanning the counts.`,
  );

  const counts = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const num = nums[i];
    const c = (counts.get(num) ?? 0) + 1;
    counts.set(num, c);
    count.set(num, c).mark(num, 'active');
    arr.pointer('i', i).mark(i, 'active');
    yield v.frame(5, c === 1 ? `First time we see ${num}` : `${num} again: seen ${times(c)} so far`);
    arr.keep(i, 'done');
  }
  arr.pointer('i', null);

  const key = (x: number) => counts.get(x) as number;
  const label = (x: number) => `${x} ×${key(x)}`;
  const heap: number[] = [];
  const tree = v.tree('min-heap by count  (value ×count)');
  const show = () => tree.setLevelOrder(heap.map(label));
  vars.set('heap size', 0);
  yield v.frame(
    7,
    `The heap keeps the smallest count on top. That top is the weakest of the candidates, so it is the one to throw out when there are more than ${k}.`,
  );

  let labelled = false;
  for (const num of counts.keys()) {
    const at = offer(heap, num, key);
    const ids = show();
    tree.mark(ids[at], 'active');
    count.mark(num, 'active');
    vars.set('heap size', heap.length).mark('heap size', 'active');
    if (heap.length <= k) {
      yield v.frame(
        9,
        heap.length < k
          ? `Push ${num} (${times(key(num))}). ${heap.length} of ${k} places used, so nothing has to go.`
          : `Push ${num} (${times(key(num))}). The heap holds exactly ${k} now, which is still allowed.`,
      );
      continue;
    }
    if (at !== 0) tree.mark(ids[0], 'compare');
    yield v.frame(
      9,
      at === 0
        ? `Push ${num} (${times(key(num))}). Its count is the smallest, so it rises to the top. The heap now holds ${k + 1}, one too many.`
        : `Push ${num} (${times(key(num))}). The heap now holds ${k + 1}, one too many. The top, ${heap[0]}, has the smallest count.`,
    );

    const gone = poll(heap, key);
    show();
    count.keep(gone, 'muted');
    vars.set('heap size', heap.length).mark('heap size', 'active');
    const insight: boolean = !labelled;
    labelled = true;
    yield v.frame(
      11,
      k === 1
        ? `Poll ${gone} (${times(key(gone))}). The value left in the heap appears at least as often, so ${gone} can't be the answer.`
        : `Poll ${gone} (${times(key(gone))}). The ${k} values left appear at least as often, so ${gone} can't be in the top ${k}.`,
      insight ? 'insight' : undefined,
    );
  }

  const result: (number | null)[] = new Array(k).fill(null);
  const out = v.array('result', result);
  yield v.frame(
    14,
    `Every count has been seen, and the heap holds the ${k === 1 ? 'most frequent value' : `${k} most frequent values`}. Polling gives the smallest count first, so fill result from the back.`,
  );

  for (let i = k - 1; i >= 0; i--) {
    const num = poll(heap, key);
    result[i] = num;
    show();
    out.set(i, num).keep(i, 'found');
    count.keep(num, 'found');
    arr.keep(nums.flatMap((x, j) => (x === num ? [j] : [])), 'found');
    vars.set('i', i).set('heap size', heap.length).mark('i', 'active');
    yield v.frame(16, `Poll ${num} (${times(key(num))}) into result[${i}]`);
  }

  yield v.frame(
    18,
    k === 1 ? `The most frequent value is ${result[0]}` : `The ${k} most frequent values are ${result.join(', ')}`,
  );
  return result;
};

export default trace;
