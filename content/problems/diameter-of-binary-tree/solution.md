## Intuition

Look at any path from above: it climbs to a single highest node, then goes down the other side. At that node it takes the deepest route into the left subtree and the deepest route into the right subtree. If the left subtree has height `L` (in nodes), walking from the bend to its deepest node takes exactly `L` edges. The same holds on the right, so the longest path that bends at a node has `L + R` edges.

The diameter is the largest `L + R` over all nodes. Notice that `L` and `R` are exactly what a height computation already produces.

## Brute force

For every node, call a separate `height` function on its two children and take `L + R`. Each height call walks the whole subtree below it, so a node at depth `d` is visited again by every one of its `d` ancestors. On a chain of 10⁵ nodes that adds up to about 5·10⁹ visits: O(n²).

## Height recursion that records the best path

Compute heights bottom-up once and collect the answer along the way:

1. `height(null) = 0`.
2. `left = height(node.left)`, `right = height(node.right)`.
3. `best = max(best, left + right)`. This is the path that bends at `node`.
4. Return `1 + max(left, right)` to the parent.

In `[1,2,null,3,4,5,null,null,6]`, node 2 gets heights 2 and 2 from its children, so `best` becomes 4 (5 → 3 → 2 → 4 → 6). The root then only offers `3 + 0 = 3`, so the answer stays 4. The longest path doesn't have to pass through the root.

## Complexity

- **Time:** O(n). Each node is visited once.
- **Space:** O(h) for the recursion, which is O(n) for a chain.

## Pitfalls

- **Edges, not nodes.** `left + right` counts edges because each height counts the nodes below the bend. Adding 1 would count nodes instead.
- **Don't just measure at the root.** `height(root.left) + height(root.right)` misses paths that live entirely inside one subtree.
- **Reset shared state.** If `best` is a field, set it back to 0 on every call. A judge may reuse the same `Solution` object.
- **Return the height, not the diameter.** The parent needs a single downward branch it can extend. A path that bends can't be extended upward.
