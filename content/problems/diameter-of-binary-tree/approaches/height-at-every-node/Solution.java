class Solution {
    public int diameterOfBinaryTree(TreeNode root) {
        if (root == null) {
            return 0;
        }
        int through = height(root.left) + height(root.right);
        int inLeft = diameterOfBinaryTree(root.left);
        int inRight = diameterOfBinaryTree(root.right);
        return Math.max(through, Math.max(inLeft, inRight));
    }

    private int height(TreeNode node) {
        if (node == null) {
            return 0;
        }
        return 1 + Math.max(height(node.left), height(node.right));
    }
}
