class Solution {
    public int minCostConnectPoints(int[][] points) {
        int n = points.length;
        boolean[] inTree = new boolean[n];
        inTree[0] = true;
        int total = 0;
        for (int added = 1; added < n; added++) {
            int cheapest = Integer.MAX_VALUE;
            int pick = -1;
            for (int a = 0; a < n; a++) {
                if (!inTree[a]) {
                    continue;
                }
                for (int b = 0; b < n; b++) {
                    if (inTree[b]) {
                        continue;
                    }
                    int d = distance(points[a], points[b]);
                    if (d < cheapest) {
                        cheapest = d;
                        pick = b;
                    }
                }
            }
            inTree[pick] = true;
            total += cheapest;
        }
        return total;
    }

    private int distance(int[] a, int[] b) {
        return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    }
}
