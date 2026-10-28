class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("s", "a".repeat(1000), "p", "a*".repeat(30) + "b"));
        tests.add(Map.of("s", "ab".repeat(500), "p", "a*b*".repeat(12) + ".*c"));
        String s = letters(800, rnd);
        tests.add(Map.of("s", s, "p", patternFor(s, rnd)));
        return tests;
    }

    private static String letters(int length, Random rnd) {
        StringBuilder s = new StringBuilder();
        while (s.length() < length) {
            char c = (char) ('a' + rnd.nextInt(3));
            int run = 1 + rnd.nextInt(4);
            for (int k = 0; k < run && s.length() < length; k++) {
                s.append(c);
            }
        }
        return s.toString();
    }

    private static String patternFor(String s, Random rnd) {
        StringBuilder p = new StringBuilder();
        int i = 0;
        while (i < s.length()) {
            int j = i;
            while (j < s.length() && s.charAt(j) == s.charAt(i)) {
                j++;
            }
            if (rnd.nextInt(10) < 3) {
                p.append(rnd.nextBoolean() ? s.charAt(i) : '.').append('*');
            } else {
                for (int k = i; k < j; k++) {
                    p.append(rnd.nextInt(5) == 0 ? '.' : s.charAt(k));
                }
            }
            if (rnd.nextInt(10) == 0) {
                p.append((char) ('d' + rnd.nextInt(20))).append('*');
            }
            i = j;
        }
        return p.toString();
    }
}
