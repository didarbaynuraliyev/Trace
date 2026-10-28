You are given the `root` of a binary tree. Walk from the root down to any node `x`. The node `x` is **good** if no node on that walk, including the root, holds a value strictly greater than `x.val`. In other words, `x` is at least as large as every one of its ancestors.

Return the number of good nodes in the tree. The root is always good, since nothing lies above it.

Trees are written in level order, with `null` for a missing child.

### Constraints

- `1 ≤ number of nodes ≤ 10⁵`
- `-10⁴ ≤ Node.val ≤ 10⁴`
