## How it works

1. Return `0` when `root == null`.
2. Offer `root` into an `ArrayDeque<TreeNode>` queue and initialize `depth = 0`.
3. While the queue is non-empty, snapshot `size = queue.size()`, poll `size` nodes (offering each node's non-null children for the next level), and increment `depth++`.
4. Return `depth`.

## Complexity

- **Time:** O(n). Every node enters and leaves the queue once.
- **Space:** O(w), where `w` is the widest level—up to `n / 2 = 5000` nodes on a balanced tree at `n = 10⁴`.

## Compared with the best approach

Counting levels with BFS avoids recursion depth on tall chains, and the exact same pattern solves *Minimum Depth of Binary Tree* faster because BFS can stop at the first leaf. For *Maximum* Depth you must visit every node anyway, so post-order recursion is shorter and uses O(log n) memory instead of O(n) on balanced trees.
