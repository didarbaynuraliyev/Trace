class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        int[] mixed = new int[n];
        for (int i = 0; i < n; i++) mixed[i] = rnd.nextInt(2_001) - 1_000;
        tests.add(Map.of("nums", mixed, "k", rnd.nextInt(2_001) - 1_000));
        int[] small = new int[n];
        for (int i = 0; i < n; i++) small[i] = rnd.nextInt(3) - 1;
        tests.add(Map.of("nums", small, "k", 0));
        int[] positive = new int[n];
        for (int i = 0; i < n; i++) positive[i] = 1 + rnd.nextInt(1_000);
        int k = 0;
        for (int i = n - 500; i < n; i++) k += positive[i];
        tests.add(Map.of("nums", positive, "k", k));
        return tests;
    }
}
