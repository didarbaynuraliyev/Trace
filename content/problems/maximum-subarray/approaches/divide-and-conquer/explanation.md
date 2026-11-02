## How it works

1. Split the block `lo..hi` at `mid`. The best subarray inside it lies entirely in the left half, entirely in the right half, or crosses the middle.
2. Solve each half recursively. A block of one element is its own answer.
3. A crossing subarray contains both `nums[mid]` and `nums[mid + 1]`. Walk left from `mid` keeping a running sum, and remember the largest one (`leftReach`). Do the same walking right from `mid + 1` (`rightReach`).
4. Return the largest of `leftBest`, `rightBest` and `leftReach + rightReach`.

## Complexity

- **Time:** O(n log n). Each level of splitting walks every element once for the crossing sums, and there are about log n levels: roughly 3.6·10⁶ additions at `n = 2·10⁵`.
- **Space:** O(log n) for the recursion stack.

## Compared with the best approach

It's accepted and a classic follow-up once you know Kadane, but it does more work for the same answer: an extra log n factor and a recursion stack, where Kadane makes one pass with two variables. The idea is still worth knowing. If each block returns four numbers instead of one (its total, best prefix, best suffix and best subarray), the walks disappear and it becomes O(n). That four-number summary is exactly what a segment tree stores in each node, which lets it answer "largest subarray sum in `l..r`" in O(log n) even while values change. Kadane can't do that.
