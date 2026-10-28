class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 300_000;
        char[] wide = randomLetters(rnd, n);
        wide[n / 4] = 'Y';
        wide[3 * n / 4] = 'Z';
        tests.add(Map.of("s", new String(wide), "t", "YZab"));
        char[] late = randomLetters(rnd, n);
        late[n - 50] = 'Y';
        late[n - 1] = 'Z';
        tests.add(Map.of("s", new String(late), "t", "ZY"));
        return tests;
    }

    static char[] randomLetters(Random rnd, int n) {
        char[] letters = new char[n];
        for (int i = 0; i < n; i++) letters[i] = (char) ('a' + rnd.nextInt(24));
        return letters;
    }
}
