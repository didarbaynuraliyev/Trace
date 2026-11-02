import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const n = nums.length;
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const seen = v.set('seen');
  yield v.frame(3, `Put every value into a set, then ask the set about each number 0…${n} in turn.`);

  for (let i = 0; i < n; i++) {
    const value = nums[i];
    seen.add(value).mark(value, 'active');
    arr.pointer('value', i).mark(i, 'active');
    for (let k = 0; k < i; k++) arr.keep(k, 'done');
    yield v.frame(
      5,
      i === n - 1
        ? `Add ${value}. The set now holds all ${n} values: n entries of extra memory just to answer yes or no.`
        : `Add ${value} to the set.`,
    );
  }
  arr.keep(n - 1, 'done').pointer('value', null);

  for (let candidate = 0; candidate <= n; candidate++) {
    vars.set('candidate', candidate).mark('candidate', 'active');
    if (!seen.has(candidate)) {
      vars.mark('candidate', 'found');
      yield v.frame(
        8,
        candidate === n
          ? `${candidate} is not in the set. Every smaller number is present, so the missing one is n itself.`
          : `${candidate} is not in the set, so it's the missing number.`,
      );
      yield v.frame(9, `Return ${candidate}.`);
      return candidate;
    }
    seen.keep(candidate, 'done').mark(candidate, 'found');
    yield v.frame(8, `${candidate} is in the set, so it's present. Try ${candidate + 1}.`);
  }
  yield v.frame(12, 'Unreachable: exactly one number of 0…n is always missing.');
  return -1;
};

export default trace;
