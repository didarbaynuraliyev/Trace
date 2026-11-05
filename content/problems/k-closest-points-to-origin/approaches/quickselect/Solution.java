class Solution {
    public int[][] kClosest(int[][] points, int k) {
        int lo = 0;
        int hi = points.length - 1;
        while (lo < hi) {
            int p = partition(points, lo, hi);
            if (p == k) {
                break;
            } else if (p < k) {
                lo = p + 1;
            } else {
                hi = p - 1;
            }
        }
        return Arrays.copyOf(points, k);
    }

    private int partition(int[][] points, int lo, int hi) {
        int mid = (lo + hi) >>> 1;
        swap(points, mid, hi);
        int pivotDist = distance(points[hi]);
        int store = lo;
        for (int i = lo; i < hi; i++) {
            if (distance(points[i]) <= pivotDist) {
                swap(points, store, i);
                store++;
            }
        }
        swap(points, store, hi);
        return store;
    }

    private void swap(int[][] points, int i, int j) {
        int[] tmp = points[i];
        points[i] = points[j];
        points[j] = tmp;
    }

    private int distance(int[] point) {
        return point[0] * point[0] + point[1] * point[1];
    }
}
