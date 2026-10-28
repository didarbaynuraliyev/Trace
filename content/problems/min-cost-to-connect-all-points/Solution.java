class Solution {
    public int minCostConnectPoints(int[][] points) {
        int n = points.length;
        int[] best = new int[n];
        Arrays.fill(best, Integer.MAX_VALUE);
        best[0] = 0;
        boolean[] inTree = new boolean[n];
        int total = 0;
        for (int added = 0; added < n; added++) {
            int pick = -1;
            for (int i = 0; i < n; i++) {
                if (!inTree[i] && (pick == -1 || best[i] < best[pick])) {
                    pick = i;
                }
            }
            inTree[pick] = true;
            total += best[pick];
            for (int i = 0; i < n; i++) {
                if (!inTree[i]) {
                    best[i] = Math.min(best[i], distance(points[pick], points[i]));
                }
            }
        }
        return total;
    }

    private int distance(int[] a, int[] b) {
        return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    }
}
