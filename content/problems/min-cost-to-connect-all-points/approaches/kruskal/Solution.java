class Solution {
    public int minCostConnectPoints(int[][] points) {
        int n = points.length;
        List<int[]> links = new ArrayList<>();
        for (int a = 0; a < n; a++) {
            for (int b = a + 1; b < n; b++) {
                links.add(new int[] {distance(points[a], points[b]), a, b});
            }
        }
        links.sort((x, y) -> Integer.compare(x[0], y[0]));
        int[] parent = new int[n];
        for (int i = 0; i < n; i++) {
            parent[i] = i;
        }
        int total = 0;
        int used = 0;
        for (int[] link : links) {
            if (used == n - 1) {
                break;
            }
            int rootA = find(parent, link[1]);
            int rootB = find(parent, link[2]);
            if (rootA != rootB) {
                parent[rootA] = rootB;
                total += link[0];
                used++;
            }
        }
        return total;
    }

    private int find(int[] parent, int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    private int distance(int[] a, int[] b) {
        return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    }
}
