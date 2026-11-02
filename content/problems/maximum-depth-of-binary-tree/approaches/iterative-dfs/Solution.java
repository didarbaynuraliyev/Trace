class Solution {
    public int maxDepth(TreeNode root) {
        if (root == null) {
            return 0;
        }
        Deque<TreeNode> nodes = new ArrayDeque<>();
        Deque<Integer> depths = new ArrayDeque<>();
        nodes.push(root);
        depths.push(1);
        int best = 0;
        while (!nodes.isEmpty()) {
            TreeNode node = nodes.pop();
            int d = depths.pop();
            best = Math.max(best, d);
            if (node.right != null) {
                nodes.push(node.right);
                depths.push(d + 1);
            }
            if (node.left != null) {
                nodes.push(node.left);
                depths.push(d + 1);
            }
        }
        return best;
    }
}
