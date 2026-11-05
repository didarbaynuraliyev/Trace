class Solution {
    public int[][] kClosest(int[][] points, int k) {
        int[][] copy = Arrays.copyOf(points, points.length);
        Arrays.sort(copy, (a, b) -> Integer.compare(distance(a), distance(b)));
        return Arrays.copyOf(copy, k);
    }

    private int distance(int[] point) {
        return point[0] * point[0] + point[1] * point[1];
    }
}
