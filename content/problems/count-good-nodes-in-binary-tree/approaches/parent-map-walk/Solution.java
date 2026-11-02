class Solution {
    public int goodNodes(TreeNode root) {
        Map<TreeNode, TreeNode> parent = new HashMap<>();
        Deque<TreeNode> queue = new ArrayDeque<>();
        queue.offer(root);
        List<TreeNode> all = new ArrayList<>();
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            all.add(node);
            if (node.left != null) {
                parent.put(node.left, node);
                queue.offer(node.left);
            }
            if (node.right != null) {
                parent.put(node.right, node);
                queue.offer(node.right);
            }
        }
        int good = 0;
        for (TreeNode node : all) {
            boolean ok = true;
            for (TreeNode anc = parent.get(node); anc != null; anc = parent.get(anc)) {
                if (anc.val > node.val) {
                    ok = false;
                    break;
                }
            }
            if (ok) {
                good++;
            }
        }
        return good;
    }
}
