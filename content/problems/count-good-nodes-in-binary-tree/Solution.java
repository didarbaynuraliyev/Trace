class Solution {
    public int goodNodes(TreeNode root) {
        return count(root, root.val);
    }

    private int count(TreeNode node, int maxOnPath) {
        if (node == null) {
            return 0;
        }
        int good = node.val >= maxOnPath ? 1 : 0;
        int nextMax = Math.max(maxOnPath, node.val);
        int left = count(node.left, nextMax);
        int right = count(node.right, nextMax);
        return good + left + right;
    }
}
