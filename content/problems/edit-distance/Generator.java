class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("word1", random(500, 4, rnd), "word2", random(500, 4, rnd)));
        tests.add(Map.of("word1", random(500, 26, rnd), "word2", random(470, 26, rnd)));
        return tests;
    }

    private static String random(int length, int letters, Random rnd) {
        StringBuilder s = new StringBuilder();
        for (int k = 0; k < length; k++) {
            s.append((char) ('a' + rnd.nextInt(letters)));
        }
        return s.toString();
    }
}
