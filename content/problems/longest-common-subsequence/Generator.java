class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("text1", random(rnd, 1000, 'a', 13), "text2", random(rnd, 1000, 'n', 13)));
        tests.add(Map.of("text1", random(rnd, 1000, 'a', 4), "text2", random(rnd, 1000, 'a', 4)));
        return tests;
    }

    private static String random(Random rnd, int length, char first, int letters) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append((char) (first + rnd.nextInt(letters)));
        }
        return sb.toString();
    }
}
