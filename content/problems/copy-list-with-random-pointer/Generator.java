class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        List<List<Integer>> uniform = new ArrayList<>();
        List<List<Integer>> towardEnd = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            int value = rnd.nextInt(20_001) - 10_000;
            Integer target = rnd.nextInt(10) == 0 ? null : rnd.nextInt(n);
            uniform.add(Arrays.asList(value, target));
            towardEnd.add(Arrays.asList(value, n - 1 - rnd.nextInt(n / 10)));
        }
        tests.add(Map.of("head", uniform));
        tests.add(Map.of("head", towardEnd));
        return tests;
    }
}
