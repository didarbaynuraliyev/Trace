## How it works

1. An empty tree (`root == null`) is balanced (`true`).
2. At `root`, call a separate `height(root.left)` and `height(root.right)` helper that recursively walks each subtree from scratch.
3. Return `true` only if `Math.abs(left - right) <= 1`, `isBalanced(root.left)` is `true`, and `isBalanced(root.right)` is `true`.

## Complexity

- **Time:** O(n · h) — O(n log n) on a balanced tree, O(n · √n) on a "comb" tree even with `&&` short-circuiting, and O(n²) without short-circuiting. Every node at depth `d` gets re-measured by all `d` of its ancestors, exceeding the time limit on the `10⁶`-node comb stress tests.
- **Space:** O(h) for the recursion stack.

## Compared with the best approach

Checking the definition top-down is intuitive because `height` and `isBalanced` stay cleanly separated. The trouble is throwing away every subtree's height right after computing it. Returning heights *up* from a single post-order pass—using `-1` as an early-exit sentinel for imbalance—visits each of the `10⁶` nodes at most once.
