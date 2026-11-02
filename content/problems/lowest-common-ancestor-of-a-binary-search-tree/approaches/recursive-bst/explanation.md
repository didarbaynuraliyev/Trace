## How it works

1. If both `p.val` and `q.val` are smaller than `root.val`, return `lowestCommonAncestor(root.left, p, q)`.
2. If both are larger than `root.val`, return `lowestCommonAncestor(root.right, p, q)`.
3. Otherwise `p` and `q` diverge here (or one equals `root`), so return `root`.

## Complexity

- **Time:** O(h). Descends one level per call (`O(log n)` on balanced BSTs, `O(n)` on skewed chains).
- **Space:** O(h) for the call stack—up to `10⁵` activation frames on a skewed BST because Java does not eliminate tail calls.

## Compared with the best approach

This performs the exact same BST comparisons as the optimal loop, written as tail recursion. Because the JVM does not optimize tail calls, replacing the recursive call with `node = node.left` / `node = node.right` inside a `while` loop is just as short and drops auxiliary memory from O(h) to O(1).
