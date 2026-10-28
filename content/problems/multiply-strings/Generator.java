class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("num1", number(rnd, 2000), "num2", number(rnd, 2000)));
        tests.add(Map.of("num1", "9".repeat(2000), "num2", "9".repeat(1999)));
        return tests;
    }

    private static String number(Random rnd, int length) {
        StringBuilder digits = new StringBuilder();
        digits.append((char) ('1' + rnd.nextInt(9)));
        for (int i = 1; i < length; i++) {
            digits.append((char) ('0' + rnd.nextInt(10)));
        }
        return digits.toString();
    }
}
