class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        int[][] wide = new int[n][];
        int[][] low = new int[n][];
        int[] anywhere = new int[n];
        int[] split = new int[n];
        for (int i = 0; i < n; i++) {
            int left = 1 + rnd.nextInt(10_000_000);
            wide[i] = new int[] {left, Math.min(10_000_000, left + rnd.nextInt(100_000))};
            int start = 1 + rnd.nextInt(5_000_000);
            low[i] = new int[] {start, start + rnd.nextInt(1_000)};
            anywhere[i] = 1 + rnd.nextInt(10_000_000);
            split[i] = i % 2 == 0 ? 1 + rnd.nextInt(5_000_000) : 6_000_000 + rnd.nextInt(4_000_000);
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("intervals", wide, "queries", anywhere));
        tests.add(Map.of("intervals", low, "queries", split));
        return tests;
    }
}
