class Solution {
    public List<List<Integer>> levelOrder(TreeNode root) {
        List<List<Integer>> levels = new ArrayList<>();
        int h = height(root);
        for (int d = 0; d < h; d++) {
            List<Integer> level = new ArrayList<>();
            collectAtDepth(root, d, level);
            levels.add(level);
        }
        return levels;
    }

    private int height(TreeNode node) {
        if (node == null) {
            return 0;
        }
        return 1 + Math.max(height(node.left), height(node.right));
    }

    private void collectAtDepth(TreeNode node, int remaining, List<Integer> out) {
        if (node == null) {
            return;
        }
        if (remaining == 0) {
            out.add(node.val);
            return;
        }
        collectAtDepth(node.left, remaining - 1, out);
        collectAtDepth(node.right, remaining - 1, out);
    }
}
