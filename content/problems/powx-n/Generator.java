class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("x", 1.00000001, "n", Integer.MAX_VALUE));
        tests.add(Map.of("x", 0.99999999, "n", Integer.MIN_VALUE));
        tests.add(Map.of("x", -1.000000005, "n", Integer.MAX_VALUE - 2 - 2 * rnd.nextInt(1000)));
        return tests;
    }
}
