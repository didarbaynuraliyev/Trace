## How it works

1. Return `0` when `root == null`.
2. Maintain two parallel `ArrayDeque` stacks—`nodes` and `depths`—seeded with `(root, 1)`, plus `best = 0`.
3. Pop `(node, d)`, update `best = Math.max(best, d)`, and push any non-null children with depth `d + 1`.
4. Return `best` when the stacks are empty.

## Complexity

- **Time:** O(n). Every node is pushed once and popped once.
- **Space:** O(h). Both stacks hold at most `h + 1` entries along the active root-to-leaf spine (up to `10⁴` on a chain).

## Compared with the best approach

Iterative DFS matches post-order recursion's O(n) time and O(h) space while keeping frames on the heap instead of the thread call stack. Because you have to manage two explicit stacks and pair every node with its depth manually, the four-line recursive `1 + Math.max(left, right)` is cleaner whenever standard recursion depth suffices.
