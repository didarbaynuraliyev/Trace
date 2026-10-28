class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        int[] steps = new int[n];
        for (int i = 0; i < n; i++) steps[i] = 1 + rnd.nextInt(2);
        tests.add(Map.of("nums", steps));
        int[] leaps = new int[n];
        for (int i = 0; i < n; i++) leaps[i] = 50_000 + rnd.nextInt(50_001);
        tests.add(Map.of("nums", leaps));
        return tests;
    }
}
