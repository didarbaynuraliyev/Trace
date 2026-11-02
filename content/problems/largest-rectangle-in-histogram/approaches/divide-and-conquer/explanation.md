## How it works

1. In any subarray `heights[lo..hi]`, find the index `minIndex` of a shortest bar.
2. Any rectangle that crosses `minIndex` is limited to `heights[minIndex]`, so the best crossing rectangle spans the entire range: `across = heights[minIndex] * (hi - lo + 1)`.
3. Every other candidate rectangle lies strictly to the left (`[lo..minIndex - 1]`) or strictly to the right (`[minIndex + 1..hi]`). Recurse on both halves and return `Math.max(across, Math.max(leftBest, rightBest))`.

## Complexity

- **Time:** O(n log n) average when minimums split ranges roughly in half, but **O(n²) worst case** on sorted or flat histograms—`minIndex` lands at `lo` every time, rescanning `n, n - 1, …` bars (`~2·10¹⁰` comparisons at `n = 2·10⁵`).
- **Space:** O(n) worst-case call-stack depth on monotonic inputs (O(log n) when balanced).

## Compared with the best approach

Like quicksort with a bad pivot, linear-scan divide and conquer collapses to O(n²) whenever the bars rise, fall, or stay equal. Backing `minIndex` queries with a sparse table or segment tree rescues worst-case O(n log n) time, at the cost of extra data structures and a `log n` factor. The monotonic stack finds every bar's left and right lower walls in one O(n) pass with a simple `ArrayDeque`.
