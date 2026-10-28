class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        int wall = n - 2;
        int[] stuck = new int[n];
        for (int i = 0; i < wall; i++) stuck[i] = Math.min(100_000, wall - i);
        stuck[wall] = 0;
        stuck[n - 1] = 1 + rnd.nextInt(100_000);
        tests.add(Map.of("nums", stuck));
        int[] open = new int[n];
        for (int i = 0; i < n; i++) open[i] = 50_000 + rnd.nextInt(50_001);
        tests.add(Map.of("nums", open));
        return tests;
    }
}
