## How it works

1. Copy `points` into `copy` so the caller's array is not mutated.
2. Sort all `n` points with `Arrays.sort` by squared Euclidean distance `x² + y²`.
3. Return `Arrays.copyOf(copy, k)`, the first `k` entries.

## Complexity

- **Time:** O(n log n). Every point takes part in the full comparison sort—roughly `1.3·10⁵` comparisons at `n = 10⁴` even when `k = 1`.
- **Space:** O(n) for `copy` and TimSort's merge buffer.

## Compared with the best approach

Three lines of library calls make this the fastest solution to write when `n` is small or `k` is close to `n`. However, it totally orders the `n − k` farthest points that get thrown away immediately. Keeping a max-heap of size `k` drops worst-case work to O(n log k) and memory to O(k), and works on arbitrarily long streams.
