class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 5000;
        int[] random = new int[n];
        for (int i = 0; i < n; i++) {
            random[i] = rnd.nextInt(1001);
        }
        tests.add(Map.of("prices", random));
        int[] zigzag = new int[n];
        for (int i = 0; i < n; i++) {
            zigzag[i] = i % 2 == 0 ? rnd.nextInt(100) : 900 + rnd.nextInt(101);
        }
        tests.add(Map.of("prices", zigzag));
        return tests;
    }
}
