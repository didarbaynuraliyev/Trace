import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const count = v.map('count  (value → times seen)');
  vars.set('k', k);
  yield v.frame(
    3,
    k === 1
      ? 'First count every value, then pick the one with the largest count.'
      : `First count every value, then pick the ${k} with the largest counts.`,
  );

  const counts = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const num = nums[i];
    const c = (counts.get(num) ?? 0) + 1;
    counts.set(num, c);
    count.set(num, c).mark(num, 'active');
    arr.pointer('i', i).mark(i, 'active');
    yield v.frame(5, c === 1 ? `First time we see ${num}` : `${num} again: seen ${c} times so far`);
    arr.keep(i, 'done');
  }
  arr.pointer('i', null);

  const buckets: number[][] = [];
  const bucketView = v.map('buckets  (frequency → values)');
  for (let f = 0; f <= n; f++) {
    buckets.push([]);
    bucketView.set(f, []);
  }
  yield v.frame(9, `A value can appear at most ${n} times, so buckets 0 to ${n} cover every possible count.`);

  for (const [num, c] of counts) {
    buckets[c].push(num);
    bucketView.set(c, buckets[c]).mark(c, 'active');
    count.mark(num, 'active');
    yield v.frame(12, `${num} appears ${c} time${c === 1 ? '' : 's'}, so it goes straight into bucket ${c}. No comparisons needed.`);
  }

  const result: (number | null)[] = new Array(k).fill(null);
  const out = v.array('result', result);
  let filled = 0;
  vars.set('filled', filled);
  yield v.frame(
    14,
    `The buckets are already in frequency order. Reading them from bucket ${n} downwards meets the most frequent values first.`,
    'insight',
  );

  let emptyFrom: number | null = null;
  for (let f = n; f > 0 && filled < k; f--) {
    const bucket = buckets[f];
    if (bucket.length === 0) {
      if (emptyFrom === null) emptyFrom = f;
      bucketView.keep(f, 'muted');
      continue;
    }
    if (emptyFrom !== null) {
      vars.set('f', f + 1);
      yield v.frame(
        16,
        emptyFrom === f + 1
          ? `Bucket ${f + 1} is empty: no value appears ${f + 1} times`
          : `Buckets ${emptyFrom} down to ${f + 1} are empty: no value appears that often`,
      );
      emptyFrom = null;
    }
    vars.set('f', f).mark('f', 'active');
    bucketView.mark(f, 'active');
    const times = `${f} time${f === 1 ? '' : 's'}`;
    yield v.frame(
      17,
      bucket.length === 1
        ? `Bucket ${f} holds ${bucket[0]}, which appears ${times}`
        : `Bucket ${f} holds ${bucket.join(', ')}: each appears ${times}`,
    );

    for (const num of bucket) {
      if (filled < k) {
        result[filled] = num;
        out.set(filled, num).keep(filled, 'found');
        filled++;
        vars.set('filled', filled).mark('filled', 'active');
        count.keep(num, 'found');
        arr.keep(nums.flatMap((x, j) => (x === num ? [j] : [])), 'found');
        yield v.frame(
          19,
          filled < k
            ? `Take ${num}. ${filled} of ${k} chosen, keep reading.`
            : `Take ${num}. That makes ${k} value${k === 1 ? '' : 's'}, so the search stops here.`,
        );
      }
    }
    bucketView.keep(f, 'done');
  }

  yield v.frame(
    23,
    k === 1 ? `The most frequent value is ${result[0]}` : `The ${k} most frequent values are ${result.join(', ')}`,
  );
  return result;
};

export default trace;
