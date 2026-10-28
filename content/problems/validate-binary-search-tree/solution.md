## Intuition

In a BST, every ancestor constrains a node. Each time the path from the root turns left at some ancestor `a`, the node must be smaller than `a`; each time it turns right, it must be larger. Taken together, those constraints form an open window `(low, high)`, and only the closest left turn and the closest right turn matter. So carry the window down: going left replaces `high` with the current value, going right replaces `low`.

## Brute force

For each node, scan its entire left subtree for the maximum and its entire right subtree for the minimum, and compare. It is correct but rescans subtrees over and over: O(n · h), which is O(n²) on a chain of 10⁵ nodes.

The tempting shortcut of comparing each node only with its two children is fast but **wrong**: in `[10, 5, 15, 2, 8, 12, 20, null, null, null, 11]` every parent-child pair is in order, yet 11 sits in the left subtree of 10.

## DFS with bounds

1. `valid(null, low, high)` is `true`.
2. If `node.val <= low` or `node.val >= high`, the node is outside its window: return `false`.
3. Return `valid(node.left, low, node.val) && valid(node.right, node.val, high)`.

Start with `valid(root, Long.MIN_VALUE, Long.MAX_VALUE)`. Because of `&&`, the first violation stops the search.

An equivalent idea: an in-order traversal of a BST visits values in strictly increasing order, so walk in order and check that each value is larger than the previous one.

## Complexity

- **Time:** O(n). Each node is checked once.
- **Space:** O(h) for the recursion, where `h` is the height.

## Pitfalls

- **Don't stop at the children.** The bound from a grandparent (or higher) can be the one that fails.
- **Integer extremes.** Using `Integer.MIN_VALUE`/`MAX_VALUE` as "no bound" rejects a tree that really contains those values, such as `[2147483647]`. Use `long` bounds or `null`.
- **Strict comparisons.** Equal values are invalid, so reject `node.val == low` and `node.val == high`.
