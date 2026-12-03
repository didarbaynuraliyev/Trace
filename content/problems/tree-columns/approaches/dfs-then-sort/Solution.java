class Solution {
    private record Spot(int column, int row, int order, int value) {
    }

    public List<List<Integer>> columns(TreeNode root) {
        List<Spot> spots = new ArrayList<>();
        collect(root, 0, 0, spots);
        spots.sort(Comparator.comparingInt(Spot::column).thenComparingInt(Spot::row).thenComparingInt(Spot::order));
        List<List<Integer>> result = new ArrayList<>();
        int previousColumn = Integer.MIN_VALUE;
        for (Spot spot : spots) {
            if (spot.column() != previousColumn) {
                result.add(new ArrayList<>());
                previousColumn = spot.column();
            }
            result.get(result.size() - 1).add(spot.value());
        }
        return result;
    }

    private void collect(TreeNode node, int column, int row, List<Spot> spots) {
        if (node == null) {
            return;
        }
        spots.add(new Spot(column, row, spots.size(), node.val));
        collect(node.left, column - 1, row + 1, spots);
        collect(node.right, column + 1, row + 1, spots);
    }
}
