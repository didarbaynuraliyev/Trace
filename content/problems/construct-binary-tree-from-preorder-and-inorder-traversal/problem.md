A binary tree with distinct values was walked twice:

- `preorder` lists the nodes in preorder: a node, then its whole left subtree, then its whole right subtree.
- `inorder` lists the same nodes in inorder: the left subtree, then the node, then the right subtree.

Rebuild the tree from these two arrays and return its root. Distinct values make the answer unique.

The tree is shown in level order, with `null` for a missing child.

### Constraints

- `1 ≤ preorder.length ≤ 10⁵`
- `inorder.length == preorder.length`
- `-10⁹ ≤ preorder[i], inorder[i] ≤ 10⁹`
- All values are distinct.
- Both arrays come from the same binary tree.
