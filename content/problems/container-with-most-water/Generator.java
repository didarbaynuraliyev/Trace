class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        int[] scattered = new int[n];
        for (int k = 0; k < n; k++) scattered[k] = rnd.nextInt(10_001);
        tests.add(Map.of("height", scattered));
        int[] ramp = new int[n];
        for (int k = 0; k < n; k++) ramp[k] = Math.min(10_000, k / 20 + rnd.nextInt(5));
        tests.add(Map.of("height", ramp));
        return tests;
    }
}
