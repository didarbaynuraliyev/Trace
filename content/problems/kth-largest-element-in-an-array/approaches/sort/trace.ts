import type { Frame, TraceFn } from '@viz';

const LIMIT = 1500;

const trace: TraceFn<{ nums: number[]; k: number }> = function* ({ nums, k }, v) {
  const work = [...nums];
  const arr = v.array('nums  (sorted in place)', work);
  const vars = v.vars();

  let frames = 0;
  const emit = function* (line: number, note: string): Generator<Frame, void, void> {
    if (frames < LIMIT) {
      frames++;
      yield v.frame(line, note);
    }
  };

  vars.set('n', work.length).set('k', k);
  yield* emit(3, `Sort all ${work.length} elements in ascending order (mutates nums; O(n log n) comparisons)`);

  let moves = 0;
  for (let i = 1; i < work.length; i++) {
    const key = work[i];
    let j = i - 1;
    if (work[j] > key) {
      while (j >= 0 && work[j] > key) {
        work[j + 1] = work[j];
        moves++;
        j--;
      }
      work[j + 1] = key;
      arr.setAll([...work]).mark(j + 1, 'active');
      vars.set('sort shifts', moves).mark('sort shifts', 'bad');
      yield* emit(
        3,
        `Arrays.sort places ${key} at index ${j + 1} (dual-pivot quicksort does ~n log n ≈ 1.7·10⁶ ops at n = 10⁵)`,
      );
    }
  }

  if (moves === 0) {
    work.sort((a, b) => a - b);
    arr.setAll([...work]);
    yield* emit(3, `Arrays.sort verifies ascending order across all ${work.length} elements`);
  }

  const idx = work.length - k;
  const ans = work[idx];
  for (let i = 0; i < idx; i++) arr.keep(i, 'bad');
  arr.pointer('n - k', idx).keep(idx, 'found').mark(idx, 'found');
  for (let i = idx + 1; i < work.length; i++) arr.keep(i, 'done');
  vars.set('answer', ans).mark('answer', 'found');

  yield v.frame(
    4,
    `Return nums[${work.length} − ${k}] = nums[${idx}] = ${ans} (sorted all ${work.length} elements, including the ${idx} smaller ones)`,
  );
  return ans;
};

export default trace;
