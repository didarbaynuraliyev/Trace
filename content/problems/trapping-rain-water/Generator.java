class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        int[] rough = new int[n];
        for (int k = 0; k < n; k++) rough[k] = rnd.nextInt(10_001);
        tests.add(Map.of("height", rough));
        int[] basin = new int[n];
        for (int k = 1; k < n - 1; k++) basin[k] = rnd.nextInt(2_000);
        basin[0] = 10_000;
        basin[n - 1] = 10_000;
        tests.add(Map.of("height", basin));
        return tests;
    }
}
