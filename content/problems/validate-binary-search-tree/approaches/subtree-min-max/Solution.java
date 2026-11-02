class Solution {
    public boolean isValidBST(TreeNode root) {
        if (root == null) {
            return true;
        }
        if (root.left != null && maxVal(root.left) >= root.val) {
            return false;
        }
        if (root.right != null && minVal(root.right) <= root.val) {
            return false;
        }
        return isValidBST(root.left) && isValidBST(root.right);
    }

    private long maxVal(TreeNode node) {
        long best = node.val;
        if (node.left != null) {
            best = Math.max(best, maxVal(node.left));
        }
        if (node.right != null) {
            best = Math.max(best, maxVal(node.right));
        }
        return best;
    }

    private long minVal(TreeNode node) {
        long best = node.val;
        if (node.left != null) {
            best = Math.min(best, minVal(node.left));
        }
        if (node.right != null) {
            best = Math.min(best, minVal(node.right));
        }
        return best;
    }
}
