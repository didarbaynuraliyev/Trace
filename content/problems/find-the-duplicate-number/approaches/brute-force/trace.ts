import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();

  let comparisons = 0;
  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('comparisons', 0);
  yield* emit(3, 'Check every pair (i, j) with i < j — respects both rules, but takes O(n²) work');

  for (let i = 0; i < nums.length; i++) {
    arr.pointer('i', i).mark(i, 'active');
    for (let j = i + 1; j < nums.length; j++) {
      comparisons++;
      arr.pointer('j', j).mark(i, 'active');
      vars.set('comparisons', comparisons);
      if (nums[i] === nums[j]) {
        arr.keep([i, j], 'found').mark(j, 'found');
        vars.mark('comparisons', 'found');
        yield v.frame(
          6,
          `nums[${i}] == nums[${j}] == ${nums[i]}: duplicate found after ${comparisons} comparison${comparisons === 1 ? '' : 's'}`,
        );
        return nums[i];
      }
      arr.mark(j, 'bad');
      vars.mark('comparisons', 'bad');
      yield* emit(5, `nums[${i}] (${nums[i]}) ≠ nums[${j}] (${nums[j]})`);
    }
    arr.keep(i, 'done');
  }

  return -1;
};

export default trace;
