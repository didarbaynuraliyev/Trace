class Solution {
    public int maxPathSum(TreeNode root) {
        if (root == null) {
            return Integer.MIN_VALUE;
        }
        int leftGain = Math.max(0, maxDown(root.left));
        int rightGain = Math.max(0, maxDown(root.right));
        int throughRoot = root.val + leftGain + rightGain;
        int bestChild = Math.max(maxPathSum(root.left), maxPathSum(root.right));
        return Math.max(throughRoot, bestChild);
    }

    private int maxDown(TreeNode node) {
        if (node == null) {
            return 0;
        }
        int child = Math.max(0, Math.max(maxDown(node.left), maxDown(node.right)));
        return node.val + child;
    }
}
