class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("n", 45));
        tests.add(Map.of("n", 43 + rnd.nextInt(2)));
        return tests;
    }
}
