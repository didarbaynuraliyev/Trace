import type { TraceFn } from '@viz';

const mul = (a: number, b: number) => a * b || 0;
const fmt = (x: number) => (x < 0 ? `(${x})` : `${x}`);

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const out = v.array('answer', nums.map(() => null));
  const vars = v.vars();
  const answer: number[] = new Array(n).fill(0);
  const product = (lo: number, hi: number, value: number) =>
    lo === hi
      ? `${value}, just nums[${lo}]`
      : `${hi - lo > 3 ? `nums[${lo}..${hi}]` : nums.slice(lo, hi + 1).map(fmt).join(' · ')} = ${value}`;

  let prefix = 1;
  vars.set('prefix', prefix);
  yield v.frame(
    5,
    'answer[i] = (everything left of i) · (everything right of i). The first sweep collects the left side in prefix.',
  );

  for (let i = 0; i < n; i++) {
    answer[i] = prefix;
    out.set(i, prefix).mark(i, 'active');
    arr.pointer('i', i).mark(i, 'active');
    if (i > 0) arr.range(0, i - 1);
    vars.mark('prefix', 'compare');
    yield v.frame(
      7,
      i === 0
        ? 'Nothing lies left of index 0, so its left product is the empty product 1'
        : `prefix = ${product(0, i - 1, prefix)}: exactly what lies left of ${i}. Store it in answer[${i}].`,
    );

    prefix = mul(prefix, nums[i]);
    vars.set('prefix', prefix).mark('prefix', 'active');
    arr.range(0, i).mark(i, 'active');
    yield v.frame(
      8,
      i < n - 1
        ? `Only now fold in nums[${i}] = ${nums[i]}: prefix = ${prefix} is ready for index ${i + 1}`
        : `Fold in nums[${i}] = ${nums[i]}. No index is left to use this full product.`,
    );
  }

  arr.pointer('i', null).range(null);
  let suffix = 1;
  vars.set('suffix', suffix).mark('suffix', 'active');
  yield v.frame(
    10,
    'Left sweep done: each answer[i] holds the product of everything left of i. A mirror sweep from the right supplies the rest.',
    'insight',
  );

  for (let i = n - 1; i >= 0; i--) {
    const left = answer[i];
    answer[i] = mul(answer[i], suffix);
    out.set(i, answer[i]).keep(i, 'found');
    arr.pointer('i', i).mark(i, 'active');
    if (i < n - 1) arr.range(i + 1, n - 1);
    else arr.range(null);
    vars.mark('suffix', 'compare');
    yield v.frame(
      12,
      i === n - 1
        ? `Nothing lies right of index ${i}, so answer[${i}] = ${fmt(left)} · 1 = ${answer[i]}`
        : `suffix = ${product(i + 1, n - 1, suffix)}: what lies right of ${i}. So answer[${i}] = ${fmt(left)} · ${fmt(suffix)} = ${answer[i]}`,
    );

    suffix = mul(suffix, nums[i]);
    vars.set('suffix', suffix).mark('suffix', 'active');
    arr.range(i, n - 1).mark(i, 'active');
    yield v.frame(
      13,
      i > 0
        ? `Fold in nums[${i}] = ${nums[i]} only after using suffix: it becomes ${suffix} for index ${i - 1}`
        : `Fold in nums[0] = ${nums[0]}. The sweep is over.`,
    );
  }

  arr.pointer('i', null).range(null);
  yield v.frame(15, 'Every answer[i] is left · right, and nums[i] itself was never multiplied into it.');
  return answer;
};

export default trace;
