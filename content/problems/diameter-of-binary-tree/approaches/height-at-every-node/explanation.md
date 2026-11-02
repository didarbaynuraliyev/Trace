## How it works

1. An empty tree has diameter 0.
2. Otherwise, measure the longest path that bends at the root: `height(root.left) + height(root.right)`. Each `height` call is its own recursive walk over that whole subtree.
3. Solve the same problem for the left subtree and for the right subtree, since the longest path may live entirely inside one of them.
4. Return the largest of the three numbers.

## Complexity

- **Time:** O(n²) on a skewed tree, O(n log n) on a balanced one. `height` visits each node once for every ancestor above it, so a chain of 10⁵ nodes costs about 5·10⁹ visits.
- **Space:** O(h) for the recursion, which is O(n) on a chain.

## Compared with the best approach

It follows the definition directly, so it's a natural first answer, and on a balanced tree it is only a log n factor slower. But every height it computes is thrown away and computed again by the next call down. The best approach notices that one height walk already sees both child heights at every node, so it records `left + right` along the way and finishes in a single O(n) pass.
