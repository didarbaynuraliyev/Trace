class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200_000;
        int[] flat = new int[n];
        Arrays.fill(flat, 10_000);
        int[] rising = new int[n];
        int[] rough = new int[n];
        for (int i = 0; i < n; i++) {
            rising[i] = 1 + (int) ((long) i * 9_999 / n);
            rough[i] = rnd.nextInt(10_001);
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("heights", flat));
        tests.add(Map.of("heights", rising));
        tests.add(Map.of("heights", rough));
        return tests;
    }
}
