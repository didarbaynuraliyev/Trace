class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int m = 100_000;
        String pattern = new String(randomLetters(rnd, m));
        String prefix = new String(randomLetters(rnd, 100_000));
        char[] shuffled = pattern.toCharArray();
        for (int i = m - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            char swap = shuffled[i];
            shuffled[i] = shuffled[j];
            shuffled[j] = swap;
        }
        tests.add(Map.of("s1", pattern, "s2", prefix + new String(shuffled)));
        int changed = rnd.nextInt(m);
        shuffled[changed] = (char) ('a' + (shuffled[changed] - 'a' + 1) % 26);
        tests.add(Map.of("s1", pattern, "s2", prefix + new String(shuffled)));
        return tests;
    }

    static char[] randomLetters(Random rnd, int n) {
        char[] letters = new char[n];
        for (int i = 0; i < n; i++) letters[i] = (char) ('a' + rnd.nextInt(26));
        return letters;
    }
}
