class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        String as = "a".repeat(100);
        tests.add(Map.of("s1", as, "s2", as, "s3", "a".repeat(199) + "b"));
        String ab = "ab".repeat(50);
        String ba = "ba".repeat(50);
        boolean flip = rnd.nextBoolean();
        tests.add(Map.of("s1", flip ? ab : ba, "s2", ab, "s3", "ab".repeat(99) + "ba"));
        return tests;
    }
}
