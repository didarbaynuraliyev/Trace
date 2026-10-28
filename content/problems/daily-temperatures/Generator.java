class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 300_000;
        int[] cooling = new int[n];
        for (int k = 0; k < n - 1; k++) {
            cooling[k] = 99 - (int) ((long) k * 69 / n);
        }
        cooling[n - 1] = 100;
        int[] flat = new int[n];
        for (int k = 0; k < n; k++) {
            flat[k] = 30 + rnd.nextInt(2);
        }
        flat[n - 1] = 100;
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("temperatures", cooling));
        tests.add(Map.of("temperatures", flat));
        return tests;
    }
}
