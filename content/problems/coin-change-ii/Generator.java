class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("amount", 4999, "coins", distinct(rnd, 300, 1, 2500, 2)));
        int[] coins;
        do {
            coins = distinct(rnd, 200, 300, 5000, 1);
        } while (count(5000, coins) > Integer.MAX_VALUE);
        tests.add(Map.of("amount", 5000, "coins", coins));
        return tests;
    }

    private static int[] distinct(Random rnd, int size, int lo, int hi, int step) {
        Set<Integer> seen = new LinkedHashSet<>();
        while (seen.size() < size) {
            seen.add((lo + rnd.nextInt(hi - lo + 1)) * step);
        }
        return seen.stream().mapToInt(Integer::intValue).toArray();
    }

    private static long count(int amount, int[] coins) {
        long[] ways = new long[amount + 1];
        ways[0] = 1;
        for (int coin : coins) {
            for (int a = coin; a <= amount; a++) {
                ways[a] = Math.min(Long.MAX_VALUE / 2, ways[a] + ways[a - coin]);
            }
        }
        return ways[amount];
    }
}
