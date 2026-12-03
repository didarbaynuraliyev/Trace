class Solution {
    private record Placed(TreeNode node, int column) {
    }

    public List<List<Integer>> columns(TreeNode root) {
        TreeMap<Integer, List<Integer>> byColumn = new TreeMap<>();
        Queue<Placed> queue = new ArrayDeque<>();
        if (root != null) {
            queue.add(new Placed(root, 0));
        }
        while (!queue.isEmpty()) {
            Placed current = queue.poll();
            TreeNode node = current.node();
            int column = current.column();
            byColumn.computeIfAbsent(column, c -> new ArrayList<>()).add(node.val);
            if (node.left != null) {
                queue.add(new Placed(node.left, column - 1));
            }
            if (node.right != null) {
                queue.add(new Placed(node.right, column + 1));
            }
        }
        return new ArrayList<>(byColumn.values());
    }
}
