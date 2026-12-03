class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("text", openerHeavy(rnd, 200_000)));
        tests.add(Map.of("text", strayClosersAtTheEnd(rnd, 200_000)));
        return tests;
    }

    private static String openerHeavy(Random rnd, int length) {
        StringBuilder text = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            int roll = rnd.nextInt(20);
            if (roll < 9) {
                text.append('(');
            } else if (roll < 13) {
                text.append(')');
            } else {
                text.append((char) ('a' + rnd.nextInt(26)));
            }
        }
        return text.toString();
    }

    private static String strayClosersAtTheEnd(Random rnd, int length) {
        StringBuilder text = new StringBuilder(length);
        int depth = length / 4;
        for (int i = 0; i < depth; i++) {
            text.append('(').append((char) ('a' + rnd.nextInt(26)));
        }
        while (text.length() < length) {
            text.append(')');
        }
        return text.toString();
    }
}
