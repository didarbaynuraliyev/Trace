class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        int[] values = distinct(n, rnd);
        int[] reversed = new int[n];
        for (int i = 0; i < n; i++) reversed[i] = values[n - 1 - i];
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("preorder", values, "inorder", reversed));
        tests.add(Map.of("preorder", values.clone(), "inorder", values.clone()));
        return tests;
    }

    private static int[] distinct(int n, Random rnd) {
        int[] values = new int[n];
        for (int i = 0; i < n; i++) values[i] = -1_000_000_000 + i * 20_000 + rnd.nextInt(20_000);
        for (int i = n - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int swap = values[i];
            values[i] = values[j];
            values[j] = swap;
        }
        return values;
    }
}
