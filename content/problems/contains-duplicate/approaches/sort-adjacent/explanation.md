## How it works

1. Sort `nums` in place.
2. Equal values are now neighbours, so compare each element with the one before it.
3. Return `true` at the first equal pair, or `false` once the scan ends.

## Complexity

- **Time:** O(n log n) for the sort, plus O(n) for the scan.
- **Space:** O(1) extra, because the array is sorted in place (Java's sort for `int[]` still uses a small O(log n) stack). Sorting a copy keeps the input intact but costs O(n).

## Compared with the best approach

It's accepted, and it's the one to pick when memory is tight, since it needs no set. But the sort does about 18 comparisons per element at `n = 3·10⁵`, where the hash set does one lookup. It also can't stop early: it sorts the whole array even when the first two values repeat. And it reorders the caller's array, which the caller may not expect.
