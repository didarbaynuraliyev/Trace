class Solution {
    public TreeNode nearestShared(TreeNode root, TreeNode p, TreeNode q) {
        Map<TreeNode, TreeNode> parent = mapParents(root, p, q);
        Set<TreeNode> ancestorsOfP = new HashSet<>();
        for (TreeNode node = p; node != null; node = parent.get(node)) {
            ancestorsOfP.add(node);
        }
        TreeNode meet = q;
        while (!ancestorsOfP.contains(meet)) {
            meet = parent.get(meet);
        }
        return meet;
    }

    private Map<TreeNode, TreeNode> mapParents(TreeNode root, TreeNode p, TreeNode q) {
        Map<TreeNode, TreeNode> parent = new HashMap<>();
        parent.put(root, null);
        Queue<TreeNode> queue = new ArrayDeque<>(List.of(root));
        while (!parent.containsKey(p) || !parent.containsKey(q)) {
            TreeNode node = queue.poll();
            if (node.left != null) {
                parent.put(node.left, node);
                queue.add(node.left);
            }
            if (node.right != null) {
                parent.put(node.right, node);
                queue.add(node.right);
            }
        }
        return parent;
    }
}
