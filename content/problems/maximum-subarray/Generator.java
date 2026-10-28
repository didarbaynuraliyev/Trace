class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        int[] mixed = new int[n];
        for (int i = 0; i < n; i++) mixed[i] = rnd.nextInt(20_001) - 10_000;
        tests.add(Map.of("nums", mixed));
        int[] drifting = new int[n];
        for (int i = 0; i < n; i++) drifting[i] = rnd.nextInt(20_001) - 9_990;
        tests.add(Map.of("nums", drifting));
        int[] negative = new int[n];
        for (int i = 0; i < n; i++) negative[i] = -1 - rnd.nextInt(10_000);
        tests.add(Map.of("nums", negative));
        return tests;
    }
}
