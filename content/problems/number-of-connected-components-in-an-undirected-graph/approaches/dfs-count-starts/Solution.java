class Solution {
    private List<List<Integer>> neighbors;
    private boolean[] seen;

    public int countComponents(int n, int[][] edges) {
        neighbors = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            neighbors.add(new ArrayList<>());
        }
        for (int[] edge : edges) {
            neighbors.get(edge[0]).add(edge[1]);
            neighbors.get(edge[1]).add(edge[0]);
        }
        seen = new boolean[n];
        int components = 0;
        for (int node = 0; node < n; node++) {
            if (!seen[node]) {
                components++;
                explore(node);
            }
        }
        return components;
    }

    private void explore(int node) {
        seen[node] = true;
        for (int next : neighbors.get(node)) {
            if (!seen[next]) {
                explore(next);
            }
        }
    }
}
