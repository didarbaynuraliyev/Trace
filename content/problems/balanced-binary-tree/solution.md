## Intuition

To decide whether a node is balanced you need the heights of its two subtrees. To decide whether the whole tree is balanced you need that answer at every node. Both come out of a single post-order walk: each subtree reports its height to its parent, and the parent checks the difference before reporting its own height.

To signal failure, return a value that can't be a height, such as `-1`. Once any subtree reports `-1`, the answer is already `false`, so every ancestor can pass `-1` straight up without doing more work.

## Brute force

At every node, call a separate `height()` on both children, compare them, then recurse into the children. A node at depth `d` is measured again by each of its `d` ancestors. With `&&` short-circuiting, a lopsided tree usually fails near the top, so the worst case is a deep "comb": a long spine of balanced nodes, each with a thin chain hanging off the other side. That shape forces about n·√n steps, or O(n²) if the checks don't short-circuit. On the million-node stress tests this takes over a second, while the single walk below takes milliseconds.

## Bottom-up heights with early failure

1. `height(null) = 0`.
2. `left = height(node.left)`. If it's `-1`, return `-1` right away.
3. `right = height(node.right)`. If it's `-1`, return `-1`.
4. If `|left - right| > 1`, this node is the culprit: return `-1`.
5. Otherwise return `1 + max(left, right)`.

The tree is balanced exactly when `height(root) != -1`.

In `[1,2,3,4,null,null,5,6,null,null,7]` both sides of the root have height 3, but node 2 sees heights 2 and 0 and reports `-1`. The root then returns `-1` without ever visiting 3, 5 or 7.

## Complexity

- **Time:** O(n). Each node is visited at most once, and early failure can only skip nodes.
- **Space:** O(h) for the recursion, which is O(n) for a chain.

## Pitfalls

- **Only checking the root.** Equal heights at the root say nothing about the nodes below it.
- **Mixing up height and depth.** The check compares subtree heights. Comparing the depths of the shallowest and deepest leaves is a different (and wrong) condition.
- **Forgetting to propagate `-1`.** If a parent treats `-1` as an ordinary height, `|(-1) - 0| = 1` can make a broken subtree look balanced.
- **Recomputing heights** in a separate helper at every node turns a linear walk into a superlinear one.
