class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        return List.of(Map.of("points", spread(2_000, rnd)));
    }

    static int[][] spread(int n, Random rnd) {
        Set<Long> seen = new HashSet<>();
        int[][] points = new int[n][];
        int count = 0;
        while (count < n) {
            int x = rnd.nextInt(2_000_001) - 1_000_000;
            int y = rnd.nextInt(2_000_001) - 1_000_000;
            if (seen.add((long) x * 4_000_003L + y)) {
                points[count++] = new int[] {x, y};
            }
        }
        return points;
    }
}
