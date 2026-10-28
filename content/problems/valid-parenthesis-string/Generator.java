class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("s", "*".repeat(98) + "(("));
        tests.add(Map.of("s", "*".repeat(49) + ")".repeat(50)));
        StringBuilder mixed = new StringBuilder();
        while (mixed.length() < 96) mixed.append(rnd.nextInt(4) == 0 ? "(*" : "**");
        mixed.append("((((");
        tests.add(Map.of("s", mixed.toString()));
        return tests;
    }
}
