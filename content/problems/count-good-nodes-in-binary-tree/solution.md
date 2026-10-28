## Intuition

A node is good when it is at least as large as everything on its path from the root. "Everything on the path" sounds like a list, but the test only ever asks one question of that list: *what is its largest value?* So instead of the path, pass down a single number, the maximum seen so far.

## Brute force

Do a DFS that keeps the current root-to-node path in a list, and for each node scan that list for a larger value. It is correct, but each node rescans its whole path: O(n · h) time, which is O(n²) on a chain of 10⁵ nodes.

## DFS with a running maximum

Define `count(node, maxOnPath)`, the number of good nodes in `node`'s subtree given the largest value above it:

1. An empty subtree has 0 good nodes.
2. `node` is good when `node.val >= maxOnPath`.
3. Its children see the maximum `max(maxOnPath, node.val)`.
4. Return `good + count(left, …) + count(right, …)`.

Call it as `count(root, root.val)`, so the root compares with itself and is good. In `[4, 6, 2, 5, 8, 3, 4]` the node 3 is larger than its parent 2 but receives `maxOnPath = 4` from the root, so it is not good.

## Complexity

- **Time:** O(n). Each node does O(1) work.
- **Space:** O(h) for the recursion, where `h` is the tree's height.

## Pitfalls

- **Compare with the path maximum, not the parent.** A node can beat its parent and still lose to a grandparent.
- **Ties count as good.** Use `>=`, not `>`.
- **Don't start the maximum at 0.** Values can be negative; start from `root.val` (or `Integer.MIN_VALUE`).
