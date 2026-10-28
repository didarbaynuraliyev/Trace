class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        for (int n : new int[] {99_999, 100_000}) {
            int[] values = new int[n];
            for (int i = 0; i < n; i++) values[i] = 1 + rnd.nextInt(1000);
            tests.add(Map.of("head", values));
        }
        return tests;
    }
}
