class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        int[] backwards = new int[n];
        for (int i = 0; i < n; i++) {
            backwards[i] = n - 1 - i;
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(keyChain(rnd, backwards));
        tests.add(keyChain(rnd, shuffled(rnd, n)));
        tests.add(nested(rnd, n));
        return tests;
    }

    private static Map<String, Object> keyChain(Random rnd, int[] order) {
        int n = order.length;
        boolean[] locked = new boolean[n];
        int[] coins = new int[n];
        int[][] keys = new int[n][0];
        int[][] inside = new int[n][0];
        int[] start = new int[n];
        for (int i = 0; i < n; i++) {
            locked[order[i]] = i > 0;
            coins[i] = rnd.nextInt(10_001);
            start[i] = i;
            if (i + 1 < n) {
                keys[order[i]] = new int[] {order[i + 1]};
            }
        }
        return Map.of("locked", locked, "coins", coins, "keys", keys, "inside", inside, "start", start);
    }

    private static Map<String, Object> nested(Random rnd, int n) {
        boolean[] locked = new boolean[n];
        int[] coins = new int[n];
        int[][] keys = new int[n][0];
        int[][] inside = new int[n][0];
        int[] everyOtherKey = new int[n / 2];
        for (int i = 0; i < n; i++) {
            locked[i] = i % 2 == 1;
            coins[i] = rnd.nextInt(10_001);
            if (i + 1 < n) {
                inside[i] = new int[] {i + 1};
            }
        }
        for (int k = 0; k < n / 2; k++) {
            everyOtherKey[k] = 2 * k + 1;
        }
        keys[0] = everyOtherKey;
        return Map.of("locked", locked, "coins", coins, "keys", keys, "inside", inside, "start", new int[] {0});
    }

    private static int[] shuffled(Random rnd, int n) {
        int[] order = new int[n];
        for (int i = 0; i < n; i++) {
            order[i] = i;
        }
        for (int i = n - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int swap = order[i];
            order[i] = order[j];
            order[j] = swap;
        }
        return order;
    }
}
