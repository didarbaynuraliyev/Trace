## How it works

1. Maintain `view`, where `view.get(d)` will hold the rightmost value at depth `d`.
2. Call `dfs(node, depth, view)` starting at `(root, 0)`.
3. Because `dfs` recurses into `node.right` before `node.left`, the very first time any `depth` is reached (`depth == view.size()`), `node` is guaranteed to be the rightmost node on that level—so append `node.val`.
4. Still recurse into `node.left` afterward, in case the left subtree extends deeper than the right one.

## Complexity

- **Time:** O(n). Every node is visited once so deeper left branches aren't missed.
- **Space:** O(h) for the call stack, where `h` is the height of the tree (O(log n) when balanced, O(n) on a chain).

## Compared with the best approach

Right-first DFS is concise and uses O(log n) space on a full balanced tree—where BFS needs O(n/2) for the bottom level. On a skewed chain, however, DFS builds an O(n) call stack while the BFS queue never holds more than `w = 1` node. Level-by-level BFS also matches the problem's "last node of every level" definition directly without relying on traversal order invariants.
