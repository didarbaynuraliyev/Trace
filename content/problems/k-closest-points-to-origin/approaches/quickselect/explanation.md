## How it works

1. Maintain a search window `[lo..hi]` over `points`.
2. In `partition(points, lo, hi)`, pick the midpoint as pivot, move it to `hi`, and sweep `i` from `lo` to `hi - 1` so every point with `distance <= pivotDist` lands before `store`, then swap the pivot into `store`.
3. If `p == k`, the `k` closest points occupy `points[0..k - 1]` and we stop. If `p < k`, search `lo = p + 1`; if `p > k`, search `hi = p - 1`.
4. Return `Arrays.copyOf(points, k)`.

## Complexity

- **Time:** O(n) average, O(n²) worst case. Expected partition sizes shrink geometrically (`n + n/2 + n/4 + … = 2n`), but adversarial pivot choices peel off one element per pass for ~`5·10⁷` steps at `n = 10⁴`.
- **Space:** O(1) extra space beyond the `k`-element output array, though `points` is rearranged in place.

## Compared with the best approach

When all `n` points already sit in a mutable in-memory array and average throughput matters most, Quickselect's O(n) expected time and O(1) auxiliary space beat both sorting and a heap. The size-`k` max-heap is preferred when you want a **guaranteed** O(n log k) worst-case bound, cannot mutate the caller's `points` array, or receive points from an unbounded stream where `n` doesn't fit in memory.
