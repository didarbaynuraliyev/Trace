class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 300_000;
        int[] falling = new int[n];
        int value = 1_000_000_000;
        for (int i = 0; i < n; i++) {
            falling[i] = value;
            value -= 1 + rnd.nextInt(6_000);
        }
        tests.add(Map.of("nums", falling, "k", n / 2));
        int[] noisy = new int[n];
        for (int i = 0; i < n; i++) noisy[i] = rnd.nextInt(2_000_000_001) - 1_000_000_000;
        tests.add(Map.of("nums", noisy, "k", n / 2 + 1));
        return tests;
    }
}
