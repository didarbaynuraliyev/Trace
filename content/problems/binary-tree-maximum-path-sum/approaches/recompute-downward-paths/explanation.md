## How it works

1. Treat the current `root` as the highest node (peak) of a candidate path: compute `leftGain = max(0, maxDown(root.left))` and `rightGain = max(0, maxDown(root.right))`, where `maxDown` walks a whole subtree to find the largest downward path starting at its root.
2. Score `throughRoot = root.val + leftGain + rightGain`.
3. Recursively call `maxPathSum(root.left)` and `maxPathSum(root.right)` in case the optimal peak lies strictly inside one of the subtrees, and return the largest of the three numbers (`Integer.MIN_VALUE` for `null`).

## Complexity

- **Time:** O(n²) worst case (O(n log n) on a balanced tree). Every node is visited by `maxDown` once for each ancestor above it—about `5·10⁹` visits on a chain of `n = 10⁵` nodes, which times out.
- **Space:** O(h) for the recursion stack.

## Compared with the best approach

Splitting "best path peaking here" (`maxPathSum`) from "best single branch downward" (`maxDown`) separates the two roles cleanly, so you cannot accidentally return a forked path to a parent. However, `maxDown` throws away every child's downward gain right after computing it. The best approach folds both jobs into a single post-order pass: each node updates a global `best` with `val + left + right` while returning `val + max(left, right)` upward in O(n) total time.
