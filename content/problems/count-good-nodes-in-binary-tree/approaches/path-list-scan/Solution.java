class Solution {
    public int goodNodes(TreeNode root) {
        return dfs(root, new ArrayList<>());
    }

    private int dfs(TreeNode node, List<Integer> path) {
        if (node == null) {
            return 0;
        }
        boolean good = true;
        for (int ancestor : path) {
            if (ancestor > node.val) {
                good = false;
            }
        }
        path.add(node.val);
        int total = (good ? 1 : 0) + dfs(node.left, path) + dfs(node.right, path);
        path.remove(path.size() - 1);
        return total;
    }
}
