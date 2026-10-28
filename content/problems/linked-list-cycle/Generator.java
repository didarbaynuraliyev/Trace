class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 300_000;
        int[] values = new int[n];
        for (int i = 0; i < n; i++) values[i] = rnd.nextInt(200_001) - 100_000;
        tests.add(Map.of("head", values, "pos", -1));
        tests.add(Map.of("head", values.clone(), "pos", n / 2 + rnd.nextInt(n / 4)));
        return tests;
    }
}
