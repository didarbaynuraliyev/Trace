## Intuition

Think of a shortlist with `k` places. Each new point is added to the shortlist; if that makes it too long, the **farthest** point on it is cut, because `k` points are already closer. To cut quickly you need instant access to the farthest shortlisted point, which is the root of a max-heap keyed by distance.

Distances only need to be compared, never reported, so use `x² + y²`. Squaring is monotonic for non-negative numbers, so it ranks points exactly like `√(x² + y²)` while staying in integers.

## Brute force: O(n log n)

Sort all points by `x² + y²` and return the first `k`. This is short and correct, and fine for `n ≤ 10⁴`. It just orders all `n` points when only the best `k` matter.

## Max-heap of size k

1. Create a max-heap ordered by squared distance.
2. For each point: push it, and if the heap now holds `k + 1` points, pop the root.
3. Pop the `k` remaining points into the result.

For `[(1,3), (-2,2), (2,-1), (4,0), (-1,-1)]` and `k = 2`, the squared distances are `10, 8, 5, 16, 2`. After the first two points the heap holds `{10, 8}`. `(2,-1)` with `5` arrives and the root `10` is evicted. `(4,0)` with `16` is itself the farthest and is evicted at once. `(-1,-1)` with `2` pushes out `8`, leaving `{5, 2}`.

**Quickselect** is another option: partition the points around a pivot distance until the first `k` positions hold the closest points. It runs in O(n) on average but O(n²) in the worst case, and it rearranges the input.

## Complexity

- **Time:** O(n log k): each of the `n` points costs at most one push and one pop on a heap of size `k + 1`.
- **Space:** O(k) for the heap, plus the output.

## Pitfalls

- **A max-heap, not a min-heap.** A min-heap of all `n` points also works, but it holds every point and costs O(n log n). The size-`k` trick needs the farthest candidate on top.
- **Don't use `Math.sqrt` or doubles.** They are slower and invite rounding issues. Squared distances fit in an `int`: `2 · (10⁴)² = 2·10⁸`.
- **Write the comparator with `Integer.compare`.** It reads clearly and can't overflow the way `distance(b) - distance(a)` could with larger coordinates.
