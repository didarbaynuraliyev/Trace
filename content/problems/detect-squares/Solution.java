class DetectSquares {
    private final Map<Integer, Integer> counts = new HashMap<>();
    private final List<int[]> points = new ArrayList<>();

    public DetectSquares() {
    }

    public void add(int[] point) {
        int key = key(point[0], point[1]);
        if (!counts.containsKey(key)) {
            points.add(new int[] {point[0], point[1]});
        }
        counts.merge(key, 1, Integer::sum);
    }

    public int count(int[] point) {
        int qx = point[0];
        int qy = point[1];
        int squares = 0;
        for (int[] corner : points) {
            int x = corner[0];
            int y = corner[1];
            if (x == qx || Math.abs(x - qx) != Math.abs(y - qy)) {
                continue;
            }
            squares += counts.get(key(x, y))
                    * counts.getOrDefault(key(x, qy), 0)
                    * counts.getOrDefault(key(qx, y), 0);
        }
        return squares;
    }

    private int key(int x, int y) {
        return x * 1001 + y;
    }
}
