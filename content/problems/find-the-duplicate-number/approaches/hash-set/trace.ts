import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  const vars = v.vars();
  const seen = v.set('seen  (O(n) extra memory — breaks rule 2!)');

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('set size', 0);
  yield* emit(3, 'Create a HashSet to remember every value seen so far');

  for (let i = 0; i < nums.length; i++) {
    const num = nums[i];
    arr.pointer('i', i).mark(i, 'active');
    if (seen.has(num)) {
      seen.mark(num, 'found');
      arr.keep(i, 'found');
      vars.mark('set size', 'bad');
      yield v.frame(
        6,
        `${num} is already in seen: return ${num} (after allocating ${seen.size} set entries, breaking the O(1)-space rule)`,
      );
      return num;
    }
    seen.add(num).mark(num, 'active');
    arr.keep(i, 'done');
    vars.set('set size', seen.size).mark('set size', 'bad');
    yield* emit(5, `seen.add(${num}) succeeds (${seen.size} stored in O(n) extra memory)`);
  }

  return -1;
};

export default trace;
