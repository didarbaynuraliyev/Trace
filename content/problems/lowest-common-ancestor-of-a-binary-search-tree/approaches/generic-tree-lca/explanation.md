## How it works

1. Treat the input as an ordinary binary tree without using the BST property.
2. If `root == null` or `root` matches `p` or `q`, return `root`.
3. Recursively search `left = lowestCommonAncestor(root.left, p, q)` and `right = lowestCommonAncestor(root.right, p, q)`.
4. If both `left` and `right` are non-null, `p` and `q` split across `root`, so return `root`; otherwise return whichever side is non-null.

## Complexity

- **Time:** O(n). Explores subtrees that cannot possibly contain `p` or `q`, visiting up to all `10⁵` nodes even on a balanced tree.
- **Space:** O(h) for the recursion stack.

## Compared with the best approach

This is the exact optimal algorithm for *Lowest Common Ancestor of a Binary Tree* where values have no order. On a **BST**, however, searching both children wastes whole subtrees: comparing `p.val` and `q.val` with `node.val` tells you which single branch to follow in O(1), cutting runtime from O(n) to O(h) (`O(log n)` on balanced trees) and space from O(h) to O(1).
