class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 300_000;
        int period = 10_000;
        int tail = 20_000;
        StringBuilder cyclic = new StringBuilder(n);
        for (int i = 0; i < n - tail; i++) cyclic.append((char) (0x4E00 + i % period));
        for (int i = 0; i < tail; i++) cyclic.append((char) (0x4E00 + period + i));
        tests.add(Map.of("s", cyclic.toString()));

        int alphabet = 6_000;
        char[] letters = new char[alphabet];
        for (int i = 0; i < alphabet; i++) letters[i] = (char) (0x4E00 + i);
        StringBuilder shuffled = new StringBuilder(n);
        while (shuffled.length() < n) {
            for (int i = alphabet - 1; i > 0; i--) {
                int j = rnd.nextInt(i + 1);
                char swap = letters[i];
                letters[i] = letters[j];
                letters[j] = swap;
            }
            shuffled.append(letters, 0, Math.min(alphabet, n - shuffled.length()));
        }
        tests.add(Map.of("s", shuffled.toString()));
        return tests;
    }
}
