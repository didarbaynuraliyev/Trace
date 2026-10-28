class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        boolean flip = rnd.nextBoolean();
        tests.add(Map.of("m", flip ? 17 : 18, "n", flip ? 18 : 17));
        tests.add(Map.of("m", flip ? 7 : 100, "n", flip ? 100 : 7));
        return tests;
    }
}
