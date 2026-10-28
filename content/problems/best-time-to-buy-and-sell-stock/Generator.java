class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 300_000;
        int[] falling = new int[n];
        for (int i = 0; i < n - 1; i++) falling[i] = 1_000_000_000 - i * 3_000 - rnd.nextInt(2_000);
        falling[n - 1] = 1_000_000_000;
        tests.add(Map.of("prices", falling));
        int[] noisy = new int[n];
        for (int i = 0; i < n; i++) noisy[i] = rnd.nextInt(1_000_000_000);
        tests.add(Map.of("prices", noisy));
        return tests;
    }
}
