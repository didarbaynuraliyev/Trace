class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        int[][] scattered = new int[n][];
        int[][] crowded = new int[n][];
        int[][] touching = new int[n][];
        for (int i = 0; i < n; i++) {
            int start = -50_000 + rnd.nextInt(99_000);
            scattered[i] = new int[] {start, start + 1 + rnd.nextInt(1_000)};
            int early = -50_000 + rnd.nextInt(50_000);
            crowded[i] = new int[] {early, early + 50_000};
            touching[i] = new int[] {-50_000 + i, -49_999 + i};
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("intervals", scattered));
        tests.add(Map.of("intervals", crowded));
        tests.add(Map.of("intervals", shuffled(rnd, touching)));
        return tests;
    }

    private static int[][] shuffled(Random rnd, int[][] items) {
        for (int i = items.length - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int[] swap = items[i];
            items[i] = items[j];
            items[j] = swap;
        }
        return items;
    }
}
