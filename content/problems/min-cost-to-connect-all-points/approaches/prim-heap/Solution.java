class Solution {
    public int minCostConnectPoints(int[][] points) {
        int n = points.length;
        boolean[] inTree = new boolean[n];
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        heap.offer(new int[] {0, 0});
        int total = 0;
        int added = 0;
        while (added < n) {
            int[] top = heap.poll();
            int point = top[1];
            if (inTree[point]) {
                continue;
            }
            inTree[point] = true;
            total += top[0];
            added++;
            for (int i = 0; i < n; i++) {
                if (!inTree[i]) {
                    heap.offer(new int[] {distance(points[point], points[i]), i});
                }
            }
        }
        return total;
    }

    private int distance(int[] a, int[] b) {
        return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    }
}
