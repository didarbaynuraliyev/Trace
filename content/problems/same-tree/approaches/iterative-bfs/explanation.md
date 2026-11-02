## How it works

1. Push the initial pair `new TreeNode[]{p, q}` into an `ArrayDeque<TreeNode[]>` queue (`ArrayDeque` forbids raw `null` elements, so wrapping pairs in a 2-element array lets `null` children travel cleanly).
2. Poll `[a, b]`. If both are `null`, `continue`.
3. If only one is `null` or `a.val != b.val`, return `false` immediately.
4. Enqueue `[a.left, b.left]` and `[a.right, b.right]`. If the queue empties without failing, return `true`.

## Complexity

- **Time:** O(min(n, m)). Stops as soon as the shallowest mismatch is polled.
- **Space:** O(w). Holds up to `n + 1` null-leaf pairs across the bottom frontier on a balanced tree (`≤ 101` pairs at `n ≤ 100`).

## Compared with the best approach

Iterative BFS avoids recursion stack limits and finds **shallow** mismatches near the root before exploring deep branches. On balanced trees, however, it allocates a `TreeNode[2]` wrapper per pair and holds O(n) frontier pairs in the queue, whereas lockstep recursion needs zero heap allocations and O(log n) stack frames.
