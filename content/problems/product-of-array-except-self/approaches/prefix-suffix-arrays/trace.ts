import type { TraceFn } from '@viz';

const fmt = (x: number) => (x < 0 ? `(${x})` : `${x}`);

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const pre = v.array('prefix  (product left of i)', nums.map(() => null));
  const suf = v.array('suffix  (product right of i)', nums.map(() => null));
  const prefix: number[] = new Array(n).fill(0);
  const suffix: number[] = new Array(n).fill(0);
  yield v.frame(
    5,
    'answer[i] = (everything left of i) · (everything right of i). Store each side in its own array first.',
  );

  prefix[0] = 1;
  pre.set(0, 1).mark(0, 'active');
  yield v.frame(6, 'Nothing lies left of index 0, so prefix[0] is the empty product 1');

  for (let i = 1; i < n; i++) {
    prefix[i] = Math.imul(prefix[i - 1], nums[i - 1]);
    pre.pointer('i', i).set(i, prefix[i]).mark(i, 'active').mark(i - 1, 'compare');
    arr.range(0, i - 1).mark(i - 1, 'compare');
    yield v.frame(
      8,
      `prefix[${i}] = prefix[${i - 1}] · nums[${i - 1}] = ${fmt(prefix[i - 1])} · ${fmt(nums[i - 1])} = ${prefix[i]}, the product of everything left of ${i}`,
    );
  }
  pre.pointer('i', null);
  arr.range(null);

  suffix[n - 1] = 1;
  suf.set(n - 1, 1).mark(n - 1, 'active');
  yield v.frame(10, `Nothing lies right of index ${n - 1}, so suffix[${n - 1}] is the empty product 1`);

  for (let i = n - 2; i >= 0; i--) {
    suffix[i] = Math.imul(suffix[i + 1], nums[i + 1]);
    suf.pointer('i', i).set(i, suffix[i]).mark(i, 'active').mark(i + 1, 'compare');
    arr.range(i + 1, n - 1).mark(i + 1, 'compare');
    yield v.frame(
      12,
      `suffix[${i}] = suffix[${i + 1}] · nums[${i + 1}] = ${fmt(suffix[i + 1])} · ${fmt(nums[i + 1])} = ${suffix[i]}, the product of everything right of ${i}`,
    );
  }
  suf.pointer('i', null);
  arr.range(null);

  const answer: number[] = new Array(n).fill(0);
  const out = v.array('answer', nums.map(() => null));
  yield v.frame(
    14,
    `Both halves are ready for every index. That cost two extra arrays of ${n} ints, which the best approach avoids.`,
    'insight',
  );

  for (let i = 0; i < n; i++) {
    answer[i] = Math.imul(prefix[i], suffix[i]);
    arr.pointer('i', i).mark(i, 'muted');
    pre.mark(i, 'compare');
    suf.mark(i, 'compare');
    out.set(i, answer[i]).keep(i, 'found');
    yield v.frame(
      16,
      `answer[${i}] = prefix[${i}] · suffix[${i}] = ${fmt(prefix[i])} · ${fmt(suffix[i])} = ${answer[i]}. nums[${i}] itself is in neither.`,
    );
  }

  arr.pointer('i', null);
  yield v.frame(
    18,
    'Done. The best approach reaches the same answer with O(1) extra space: it keeps the prefixes in answer itself and the suffix in one running variable.',
  );
  return answer;
};

export default trace;
