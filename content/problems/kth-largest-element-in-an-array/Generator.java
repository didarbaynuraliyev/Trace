class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        int[] random = new int[n];
        for (int i = 0; i < n; i++) {
            random[i] = rnd.nextInt(20_001) - 10_000;
        }
        int[] spread = new int[n];
        for (int i = 0; i < n; i++) {
            spread[i] = (i * 7_919) % 20_001 - 10_000;
        }
        return List.of(
                Map.of("nums", random, "k", n / 2),
                Map.of("nums", spread, "k", n / 2 + 1));
    }
}
