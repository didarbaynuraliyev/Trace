class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 10_000;
        char[] same = new char[n];
        Arrays.fill(same, (char) ('a' + rnd.nextInt(26)));
        tests.add(Map.of("s", new String(same)));

        char[] alternating = new char[n];
        for (int i = 0; i < n; i++) alternating[i] = i % 2 == 0 ? 'x' : 'y';
        tests.add(Map.of("s", new String(alternating)));
        return tests;
    }
}
