## Intuition

The mirror of a tree is a root whose left side is the mirror of the old right side and whose right side is the mirror of the old left side. That definition is already a recursive algorithm.

## Post-order recursion

1. Return `null` for an empty tree.
2. Invert the left subtree and the right subtree.
3. Put the inverted right subtree on the left and the inverted left subtree on the right.

## Complexity

- **Time:** O(n). Each node is visited once.
- **Space:** O(h) for the recursion, which is O(log n) for a balanced tree and O(n) for a skewed chain.

## Pitfalls

- **Swap with saved references.** Writing `root.left = invertTree(root.right); root.right = invertTree(root.left);` uses the *already replaced* left child on the second line.
- **Return the root,** not a new tree; the inversion happens in place.
- **The empty tree** must return `null`, not throw.
