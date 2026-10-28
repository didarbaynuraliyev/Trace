class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200_000;
        int[][] apart = new int[n][];
        int[][] scattered = new int[n][];
        int[][] chain = new int[n][];
        for (int i = 0; i < n; i++) {
            apart[i] = new int[] {3 * i, 3 * i + 1};
            int start = rnd.nextInt(999_990_000);
            scattered[i] = new int[] {start, start + rnd.nextInt(10_000)};
            chain[i] = new int[] {2 * i, 2 * i + 2};
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("intervals", shuffled(rnd, apart)));
        tests.add(Map.of("intervals", scattered));
        tests.add(Map.of("intervals", shuffled(rnd, chain)));
        return tests;
    }

    private static int[][] shuffled(Random rnd, int[][] items) {
        for (int i = items.length - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int[] swap = items[i];
            items[i] = items[j];
            items[j] = swap;
        }
        return items;
    }
}
