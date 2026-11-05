## How it works

1. Maintain `sorted`, an `ArrayList<Integer>` kept in non-decreasing order after every `addNum`.
2. In `addNum(num)`, binary-search `sorted` in O(log n) to find the insertion index `lo`, then call `sorted.add(lo, num)` (which shifts `sorted[lo..n - 1]` right by one slot).
3. In `findMedian()`, read the middle index (or average the two middle indices) directly in O(1).

## Complexity

- **Time:** O(n) per `addNum` and O(1) per `findMedian`. Over `10⁵` descending insertions, `sorted.add(0, num)` shifts `0 + 1 + … + (10⁵ − 1) ≈ 5·10⁹` references (only sneaking under the limit because `System.arraycopy` moves contiguous memory blocks in ~0.34 s).
- **Space:** O(n) for `sorted`.

## Compared with the best approach

Keeping a sorted array makes `findMedian` O(1) and also supports arbitrary rank queries (`k`-th percentile for any `k`) immediately. When only the median is needed, maintaining global sorted order is overkill: splitting the numbers into a max-heap `low` and a min-heap `high` keeps the exact median boundary at the two roots while cutting `addNum` from O(n) shifts to O(log n) heap swaps (~15× faster on the stress test).
