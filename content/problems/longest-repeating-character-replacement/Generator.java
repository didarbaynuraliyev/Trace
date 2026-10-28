class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        tests.add(Map.of("s", randomLetters(rnd, n, 2), "k", 50_000));
        tests.add(Map.of("s", randomLetters(rnd, n, 26), "k", 100_000));
        return tests;
    }

    static String randomLetters(Random rnd, int n, int alphabet) {
        char[] letters = new char[n];
        for (int i = 0; i < n; i++) letters[i] = (char) ('A' + rnd.nextInt(alphabet));
        return new String(letters);
    }
}
