class Solution {
    public int[] findRedundantConnection(int[][] edges) {
        int n = edges.length;
        List<List<Integer>> neighbors = new ArrayList<>();
        for (int i = 0; i <= n; i++) {
            neighbors.add(new ArrayList<>());
        }
        for (int[] edge : edges) {
            if (connected(neighbors, edge[0], edge[1], new HashSet<>())) {
                return edge;
            }
            neighbors.get(edge[0]).add(edge[1]);
            neighbors.get(edge[1]).add(edge[0]);
        }
        return new int[0];
    }

    private boolean connected(List<List<Integer>> neighbors, int from, int to, Set<Integer> seen) {
        if (from == to) {
            return true;
        }
        seen.add(from);
        for (int next : neighbors.get(from)) {
            if (!seen.contains(next) && connected(neighbors, next, to, seen)) {
                return true;
            }
        }
        return false;
    }
}
