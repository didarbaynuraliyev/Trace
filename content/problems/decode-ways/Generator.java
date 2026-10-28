class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        StringBuilder rich = new StringBuilder();
        for (int k = 0; k < 44; k++) rich.append(rnd.nextBoolean() ? '1' : '2');
        rich.append('3');
        while (rich.length() < 100) rich.append((char) ('3' + rnd.nextInt(7)));
        tests.add(Map.of("s", rich.toString()));
        StringBuilder dead = new StringBuilder();
        for (int k = 0; k < 49; k++) dead.append(rnd.nextBoolean() ? '1' : '2');
        dead.append("30");
        for (int k = 0; k < 49; k++) dead.append(rnd.nextBoolean() ? '1' : '2');
        tests.add(Map.of("s", dead.toString()));
        return tests;
    }
}
