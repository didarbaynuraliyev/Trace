class Solution {
    public TreeNode nearestShared(TreeNode root, TreeNode p, TreeNode q) {
        if (root == null || root == p || root == q) {
            return root;
        }
        TreeNode fromLeft = nearestShared(root.left, p, q);
        TreeNode fromRight = nearestShared(root.right, p, q);
        if (fromLeft != null && fromRight != null) {
            return root;
        }
        return fromLeft != null ? fromLeft : fromRight;
    }
}
