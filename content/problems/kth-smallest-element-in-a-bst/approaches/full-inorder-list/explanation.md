## How it works

1. Traverse the BST in order (`inorder(node.left)`, `values.add(node.val)`, `inorder(node.right)`), which appends all `n` values in strictly increasing order.
2. Return `values.get(k - 1)`.

## Complexity

- **Time:** O(n). Every node in the tree is visited even when `k = 1`.
- **Space:** O(n) for the `values` list, plus O(h) recursion stack.

## Compared with the best approach

Full in-order into a list exploits the BST property to drop sorting from O(n log n) to O(n), and takes only a few lines of recursive code. It still allocates O(n) memory and walks all `n − k` larger nodes after the answer is already sitting at `values.get(k - 1)`. Using an explicit O(h) stack lets you return on the `k`-th pop in O(h + k) time without touching the rest of the tree.
