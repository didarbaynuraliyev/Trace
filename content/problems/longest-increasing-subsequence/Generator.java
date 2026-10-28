class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 100_000;
        int[] random = new int[n];
        for (int k = 0; k < n; k++) random[k] = rnd.nextInt(2_000_000_001) - 1_000_000_000;
        tests.add(Map.of("nums", random));
        int[] climbing = new int[n];
        for (int k = 0; k < n; k++) climbing[k] = -1_000_000_000 + k * 19_000 + rnd.nextInt(30_000);
        tests.add(Map.of("nums", climbing));
        return tests;
    }
}
