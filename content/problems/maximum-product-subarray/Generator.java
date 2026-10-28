class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        int[] signs = new int[n];
        for (int k = 0; k < n; k++) signs[k] = rnd.nextBoolean() ? 1 : -1;
        for (int placed = 0; placed < 26; placed++) {
            int at = rnd.nextInt(n);
            if (Math.abs(signs[at]) == 1) signs[at] *= placed == 0 ? 3 : 2;
        }
        tests.add(Map.of("nums", signs));
        int[] blocks = new int[n];
        for (int k = 0; k < n; k++) blocks[k] = k % 9 == 8 ? 0 : rnd.nextInt(21) - 10;
        tests.add(Map.of("nums", blocks));
        return tests;
    }
}
