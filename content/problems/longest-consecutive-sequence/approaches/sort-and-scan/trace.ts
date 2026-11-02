import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  if (nums.length === 0) {
    yield v.frame(3, 'Check for an empty array first: the scan below starts from the first value.');
    yield v.frame(4, 'The array is empty, so there is no run at all: return 0');
    return 0;
  }
  yield v.frame(3, `${nums.length} value${nums.length === 1 ? '' : 's'}, so there is at least one run. Sort first: then every run of consecutive values sits side by side, with duplicates right next to each other.`);

  nums.sort((a, b) => a - b);
  arr.setAll(nums);
  yield v.frame(6, `Sorted in place: ${nums.join(', ')}. That costs O(n log n), and it reorders the caller's array.`);

  let longest = 1;
  let length = 1;
  let start = 0;
  arr.range(0, 0).mark(0, 'active');
  vars.set('length', length).set('longest', longest);
  yield v.frame(8, `${nums[0]} on its own is a run of length 1, so both length and longest start at 1.`);

  for (let i = 1; i < nums.length; i++) {
    vars.set('i', i);
    arr.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
    if (nums[i] === nums[i - 1]) {
      arr.keep(i, 'muted');
      yield v.frame(11, `${nums[i]} equals the value before it. A duplicate doesn't extend the run, so skip it.`);
      continue;
    }
    if (nums[i] === nums[i - 1] + 1) {
      length++;
      arr.range(start, i);
      vars.set('length', length).mark('length', 'active');
      yield v.frame(14, `${nums[i]} = ${nums[i - 1]} + 1, so the run grows to length ${length}`);
    } else {
      length = 1;
      start = i;
      arr.range(start, i);
      vars.set('length', length).mark('length', 'active');
      yield v.frame(16, `${nums[i]} is more than ${nums[i - 1]} + 1, so the run breaks and a new one starts here with length 1`);
    }

    if (length > longest) {
      longest = length;
      vars.set('longest', longest).mark('longest', 'found');
      yield v.frame(18, `Length ${length} beats the best so far, so longest = ${longest}`);
    } else {
      vars.mark('longest', 'compare');
      yield v.frame(18, `Length ${length} doesn't beat ${longest}, so longest stays ${longest}`);
    }
  }

  arr.pointer('i', null).range(null);
  vars.mark('longest', 'found');
  yield v.frame(20, `One scan over the sorted array found every run. The longest has length ${longest}.`);
  return longest;
};

export default trace;
