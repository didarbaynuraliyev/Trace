class DetectSquares {
    private final List<int[]> points = new ArrayList<>();
    private final Map<Integer, Integer> counts = new HashMap<>();

    public DetectSquares() {
    }

    public void add(int[] point) {
        points.add(new int[] {point[0], point[1]});
        counts.merge(key(point[0], point[1]), 1, Integer::sum);
    }

    public int count(int[] point) {
        int qx = point[0];
        int qy = point[1];
        int squares = 0;
        for (int[] a : points) {
            for (int[] b : points) {
                if (a[0] == qx && a[1] != qy && b[1] == qy
                        && Math.abs(a[1] - qy) == Math.abs(b[0] - qx)) {
                    squares += counts.getOrDefault(key(b[0], a[1]), 0);
                }
            }
        }
        return squares;
    }

    private int key(int x, int y) {
        return x * 1001 + y;
    }
}
