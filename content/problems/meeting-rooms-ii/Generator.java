class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200_000;
        int[][] crowded = new int[n][];
        int[][] scattered = new int[n][];
        int[][] chain = new int[n][];
        for (int i = 0; i < n; i++) {
            int early = rnd.nextInt(500_000);
            crowded[i] = new int[] {early, early + 500_000};
            int start = rnd.nextInt(999_000);
            scattered[i] = new int[] {start, start + 1 + rnd.nextInt(1_000)};
            chain[i] = new int[] {5 * i, 5 * i + 5};
        }
        for (int i = n - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int[] swap = chain[i];
            chain[i] = chain[j];
            chain[j] = swap;
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("intervals", crowded));
        tests.add(Map.of("intervals", scattered));
        tests.add(Map.of("intervals", chain));
        return tests;
    }
}
