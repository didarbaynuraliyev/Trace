class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 1000;
        int[] random = new int[n];
        for (int i = 0; i < n; i++) random[i] = rnd.nextInt(1000);
        tests.add(Map.of("cost", random));

        int[] equal = new int[n];
        Arrays.fill(equal, 1 + rnd.nextInt(999));
        tests.add(Map.of("cost", equal));
        return tests;
    }
}
