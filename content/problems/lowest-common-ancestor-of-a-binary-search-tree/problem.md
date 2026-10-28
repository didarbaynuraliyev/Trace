You are given the `root` of a binary search tree and two different nodes `p` and `q` that both belong to it. Return their lowest common ancestor: the deepest node that has both `p` and `q` in its subtree.

A node counts as part of its own subtree, so if `p` sits somewhere below `q`, the answer is `q` itself.

In a binary search tree, every value in a node's left subtree is smaller than the node's value, and every value in its right subtree is larger.

In the tests, `p` and `q` are given by their values, and the expected answer is the value of the ancestor node. Trees are written in level order, with `null` for a missing child.

### Constraints

- `2 ≤ number of nodes ≤ 10⁵`
- `-10⁹ ≤ Node.val ≤ 10⁹`
- All values are distinct.
- `p ≠ q`, and both are nodes of the tree.
