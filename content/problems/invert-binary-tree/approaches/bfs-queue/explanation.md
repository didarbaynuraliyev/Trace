## How it works

1. If `root == null`, return `null`.
2. Push `root` into an `ArrayDeque<TreeNode>` queue.
3. While the queue is non-empty, `poll()` a `node`, swap `node.left` and `node.right` via a temporary variable, and enqueue whichever children are non-null.
4. Return `root`.

## Complexity

- **Time:** O(n). Every node enters and leaves the queue once and swaps two pointers in O(1).
- **Space:** O(w), where `w` is the maximum width of a level—up to `⌈n / 2⌉` on a complete binary tree (`≈ 50` nodes at `n = 100`), and `1` on a skewed chain.

## Compared with the best approach

Iterative BFS avoids recursion entirely, which makes it immune to call-stack limits on pathological million-node chains. On balanced trees, however, the queue holds the whole bottom level (`O(n)` nodes) whereas post-order recursion holds only one root-to-leaf path (`O(log n)` frames) in half the code.
