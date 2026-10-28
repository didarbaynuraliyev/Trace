class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 100;
        int[] random = new int[n];
        for (int i = 0; i < n; i++) random[i] = rnd.nextInt(401);
        tests.add(Map.of("nums", random));

        int[] ends = new int[n - 1];
        for (int i = 0; i < ends.length; i++) ends[i] = 1 + rnd.nextInt(10);
        ends[0] = 400;
        ends[ends.length - 1] = 400;
        tests.add(Map.of("nums", ends));
        return tests;
    }
}
