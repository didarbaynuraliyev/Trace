import type { TraceFn } from '@viz';

const times = (c: number) => `${c} time${c === 1 ? '' : 's'}`;

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const count = v.map('count  (value → times seen)');
  vars.set('k', k);
  yield v.frame(
    3,
    `Count every value, then sort the distinct values by count, largest first, and keep the first ${k === 1 ? 'one' : k}.`,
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

  const distinct = [...counts.keys()];
  const d = distinct.length;
  const vals = v.array('distinct', distinct);
  const cnts = v.array('count', distinct.map((x) => counts.get(x) as number));
  yield v.frame(7, `Copy the ${d} distinct values into a list. They are in no useful order yet.`);

  let comparisons = 0;
  vars.set('comparisons', comparisons);
  yield v.frame(
    8,
    'A sort learns the order only by comparing two counts at a time. On a list this short, Java\'s sort is an insertion sort: each value slides left past every value with a smaller count.',
  );

  for (let i = 1; i < d; i++) {
    let j = i;
    while (j > 0) {
      const a = distinct[j];
      const b = distinct[j - 1];
      const ca = counts.get(a) as number;
      const cb = counts.get(b) as number;
      comparisons++;
      vars.set('comparisons', comparisons).mark('comparisons', 'active');
      if (ca > cb) {
        distinct[j] = b;
        distinct[j - 1] = a;
        vals.swap(j, j - 1).mark(j - 1, 'active').mark(j, 'compare');
        cnts.swap(j, j - 1).mark(j - 1, 'active').mark(j, 'compare');
        yield v.frame(8, `${a} appears ${times(ca)}, more than ${b} (${times(cb)}), so ${a} moves in front of it`);
        j--;
      } else {
        vals.mark(j, 'active').mark(j - 1, 'compare');
        cnts.mark(j, 'active').mark(j - 1, 'compare');
        yield v.frame(
          8,
          ca === cb
            ? `${a} and ${b} both appear ${times(ca)}. A tie, so ${a} stays where it is.`
            : `${a} appears ${times(ca)}, fewer than ${b} (${times(cb)}), so ${a} is already in place`,
        );
        break;
      }
    }
  }

  vars.mark('comparisons', 'active');
  yield v.frame(
    8,
    `Sorted after ${comparisons} comparison${comparisons === 1 ? '' : 's'}. For d distinct values a sort needs about d·log d of them. That log factor is what bucket sort avoids.`,
    'insight',
  );

  const result: (number | null)[] = new Array(k).fill(null);
  const out = v.array('result', result);
  yield v.frame(9, `The most frequent values are now at the front, so the answer is simply the first ${k === 1 ? 'entry' : `${k} entries`}.`);

  for (let i = 0; i < k; i++) {
    result[i] = distinct[i];
    out.set(i, distinct[i]).keep(i, 'found');
    vals.keep(i, 'found');
    cnts.keep(i, 'found');
    count.keep(distinct[i], 'found');
    arr.keep(nums.flatMap((x, j) => (x === distinct[i] ? [j] : [])), 'found');
    vars.set('i', i).mark('i', 'active');
    yield v.frame(
      11,
      i + 1 < k
        ? `Take ${distinct[i]} (${times(counts.get(distinct[i]) as number)}). ${i + 1} of ${k} chosen.`
        : k === 1
          ? `Take ${distinct[i]} (${times(counts.get(distinct[i]) as number)}). That is the one value we need.`
          : `Take ${distinct[i]} (${times(counts.get(distinct[i]) as number)}). That makes ${k}.`,
    );
  }

  for (let i = k; i < d; i++) {
    vals.keep(i, 'muted');
    cnts.keep(i, 'muted');
  }
  yield v.frame(
    13,
    k === 1 ? `The most frequent value is ${result[0]}` : `The ${k} most frequent values are ${result.join(', ')}`,
  );
  return result;
};

export default trace;
