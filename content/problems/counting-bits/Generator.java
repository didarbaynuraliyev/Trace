class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("n", 100_000));
        tests.add(Map.of("n", 65_536 + rnd.nextInt(30_000)));
        return tests;
    }
}
