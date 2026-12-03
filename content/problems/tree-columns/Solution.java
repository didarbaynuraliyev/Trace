class Solution {
    private record Placed(TreeNode node, int column) {
    }

    public List<List<Integer>> columns(TreeNode root) {
        List<List<Integer>> result = new ArrayList<>();
        if (root == null) {
            return result;
        }
        Map<Integer, List<Integer>> byColumn = new HashMap<>();
        Queue<Placed> queue = new ArrayDeque<>();
        queue.add(new Placed(root, 0));
        int leftmost = 0;
        while (!queue.isEmpty()) {
            Placed current = queue.poll();
            TreeNode node = current.node();
            int column = current.column();
            byColumn.computeIfAbsent(column, c -> new ArrayList<>()).add(node.val);
            leftmost = Math.min(leftmost, column);
            if (node.left != null) {
                queue.add(new Placed(node.left, column - 1));
            }
            if (node.right != null) {
                queue.add(new Placed(node.right, column + 1));
            }
        }
        for (int column = leftmost; column < leftmost + byColumn.size(); column++) {
            result.add(byColumn.get(column));
        }
        return result;
    }
}
