class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 10_000;

        int[] mixed = new int[n];
        for (int i = 0; i < n; i++) mixed[i] = 1 + rnd.nextInt(1_000_000_000);
        tests.add(Map.of("piles", mixed, "h", n));

        int[] large = new int[n];
        for (int i = 0; i < n; i++) large[i] = 100_000_000 + rnd.nextInt(900_000_001);
        tests.add(Map.of("piles", large, "h", 2 * n + rnd.nextInt(n)));

        int[] spread = new int[n];
        for (int i = 0; i < n; i++) spread[i] = 1 + rnd.nextInt(1_000_000_000);
        tests.add(Map.of("piles", spread, "h", 5_000_000 + rnd.nextInt(1_000_000)));
        return tests;
    }
}
