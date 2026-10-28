class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200_000;
        int[][] backToBack = new int[n][];
        int[][] oneClash = new int[n][];
        for (int i = 0; i < n; i++) {
            backToBack[i] = new int[] {5 * i, 5 * i + 5};
            oneClash[i] = new int[] {5 * i, 5 * i + 4};
        }
        shuffle(rnd, backToBack, n);
        int k = rnd.nextInt(n - 1);
        oneClash[n - 1] = new int[] {5 * k + 2, 5 * k + 3};
        shuffle(rnd, oneClash, n - 1);
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("intervals", backToBack));
        tests.add(Map.of("intervals", oneClash));
        return tests;
    }

    private static void shuffle(Random rnd, int[][] items, int length) {
        for (int i = length - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int[] swap = items[i];
            items[i] = items[j];
            items[j] = swap;
        }
    }
}
