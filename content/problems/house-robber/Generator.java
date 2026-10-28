class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 100;
        int[] random = new int[n];
        for (int i = 0; i < n; i++) random[i] = rnd.nextInt(401);
        tests.add(Map.of("nums", random));

        int[] equal = new int[n];
        Arrays.fill(equal, 400);
        tests.add(Map.of("nums", equal));
        return tests;
    }
}
