class Solution {
    public int[] findRedundantConnection(int[][] edges) {
        int n = edges.length;
        List<List<Integer>> neighbors = new ArrayList<>();
        for (int i = 0; i <= n; i++) {
            neighbors.add(new ArrayList<>());
        }
        int[] degree = new int[n + 1];
        for (int[] edge : edges) {
            neighbors.get(edge[0]).add(edge[1]);
            neighbors.get(edge[1]).add(edge[0]);
            degree[edge[0]]++;
            degree[edge[1]]++;
        }
        Deque<Integer> leaves = new ArrayDeque<>();
        for (int node = 1; node <= n; node++) {
            if (degree[node] == 1) {
                leaves.add(node);
            }
        }
        while (!leaves.isEmpty()) {
            int leaf = leaves.poll();
            degree[leaf] = 0;
            for (int next : neighbors.get(leaf)) {
                if (degree[next] > 0 && --degree[next] == 1) {
                    leaves.add(next);
                }
            }
        }
        for (int i = n - 1; i >= 0; i--) {
            if (degree[edges[i][0]] > 0 && degree[edges[i][1]] > 0) {
                return edges[i];
            }
        }
        return new int[0];
    }
}
