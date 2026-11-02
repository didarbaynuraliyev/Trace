## How it works

1. Walk the entire tree with `collect`, appending every node's value to `values` in preorder without using the BST property.
2. Call `Collections.sort(values)` to put all `n` numbers in ascending order.
3. Return `values.get(k - 1)`.

## Complexity

- **Time:** O(n log n). Collecting takes O(n) and sorting `n` values takes O(n log n)—around `1.3·10⁵` comparisons at `n = 10⁴` even when `k = 1`.
- **Space:** O(n) for `values`, plus O(h) recursion stack.

## Compared with the best approach

This works on *any* binary tree, BST or not, making it a quick sanity check in tests. On a BST, however, the tree is already sorted: an in-order traversal reads values in ascending order for free, and an iterative in-order walk stops as soon as the `k`-th value is popped—running in O(h + k) time and O(h) space.
