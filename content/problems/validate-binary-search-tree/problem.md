Given the `root` of a binary tree, decide whether it is a valid **binary search tree**. That means every node satisfies both rules:

- every value in its left subtree is **strictly smaller** than the node's value, and
- every value in its right subtree is **strictly larger** than the node's value.

The rules apply to whole subtrees, not just to a node's direct children, and equal values are not allowed anywhere they would have to compare.

Return `true` if the tree is a valid BST and `false` otherwise.

Trees are written in level order, with `null` for a missing child.

### Constraints

- `1 ≤ number of nodes ≤ 10⁵`
- `-2³¹ ≤ Node.val ≤ 2³¹ - 1`
