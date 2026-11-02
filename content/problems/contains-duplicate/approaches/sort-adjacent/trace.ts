import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[] }> = function* ({ nums }, v) {
  const arr = v.array('nums', nums);
  yield v.frame(3, 'Copies of the same value can be far apart. Sorting puts them side by side.');

  const sorted = [...nums].sort((a, b) => a - b);
  arr.setAll(sorted);
  yield v.frame(
    3,
    'Sorted in place (the caller\'s array is reordered too). A repeat must now sit right next to its copy, so only neighbours need checking.',
  );

  for (let i = 1; i < sorted.length; i++) {
    arr.pointer('i', i).mark(i, 'active').mark(i - 1, 'compare');
    if (sorted[i] === sorted[i - 1]) {
      arr.keep([i - 1, i], 'bad');
      yield v.frame(5, `${sorted[i]} equals its left neighbour, so this value appears twice`, 'aha');
      yield v.frame(6, 'One repeat is enough, so return true without checking the rest');
      return true;
    }
    yield v.frame(5, `${sorted[i - 1]} ≠ ${sorted[i]}: in sorted order no other copy of ${sorted[i - 1]} can come later`);
    arr.keep(i - 1, 'done');
  }

  arr.pointer('i', null).keep(sorted.length - 1, 'done');
  yield v.frame(9, 'No two neighbours are equal. In a sorted array that means no value repeats, so return false.');
  return false;
};

export default trace;
