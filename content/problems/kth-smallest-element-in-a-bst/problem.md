You are given the `root` of a binary search tree and an integer `k`. Return the `k`-th smallest value stored in the tree, counting from 1: `k = 1` asks for the minimum, `k = 2` for the next value up, and so on.

In a binary search tree, every value in a node's left subtree is smaller than the node's value and every value in its right subtree is larger.

Trees are written in level order, with `null` for a missing child.

### Constraints

- `1 ≤ k ≤ n ≤ 10⁴`, where `n` is the number of nodes
- `0 ≤ Node.val ≤ 10⁴`
- All values are distinct and the tree is a valid BST.

### Follow-up

If the tree changed often (insertions and deletions) and you had to answer many such queries, what extra information would you keep in each node?
