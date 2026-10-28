class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("coins", distinct(rnd, 12, 2, 100, 2), "amount", 9_999));
        tests.add(Map.of("coins", distinct(rnd, 12, 30, 600, 1), "amount", 10_000));
        int[] withOne = distinct(rnd, 12, 2, 1_000, 1);
        withOne[0] = 1;
        tests.add(Map.of("coins", withOne, "amount", 9_973));
        return tests;
    }

    private static int[] distinct(Random rnd, int count, int lo, int hi, int multiple) {
        Set<Integer> picked = new LinkedHashSet<>();
        while (picked.size() < count) {
            int value = lo + rnd.nextInt(hi - lo + 1);
            picked.add(value - value % multiple);
        }
        int[] coins = new int[count];
        int k = 0;
        for (int value : picked) coins[k++] = value;
        return coins;
    }
}
