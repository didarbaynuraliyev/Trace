class Solution {
    public TreeNode nearestShared(TreeNode root, TreeNode p, TreeNode q) {
        List<TreeNode> toP = new ArrayList<>();
        List<TreeNode> toQ = new ArrayList<>();
        findPath(root, p, toP);
        findPath(root, q, toQ);
        int shared = 0;
        while (shared < toP.size() && shared < toQ.size() && toP.get(shared) == toQ.get(shared)) {
            shared++;
        }
        return toP.get(shared - 1);
    }

    private boolean findPath(TreeNode node, TreeNode target, List<TreeNode> path) {
        if (node == null) {
            return false;
        }
        path.add(node);
        if (node == target || findPath(node.left, target, path) || findPath(node.right, target, path)) {
            return true;
        }
        path.remove(path.size() - 1);
        return false;
    }
}
