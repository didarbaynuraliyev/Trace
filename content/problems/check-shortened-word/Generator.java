class Generator {
    private static final int LENGTH = 200_000;

    static List<Map<String, Object>> generate(Random rnd) {
        String word = randomWord(rnd, LENGTH);
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("word", word, "shortened", shorten(rnd, word)));
        tests.add(Map.of("word", word, "shortened", hugeRuns(word.charAt(0))));
        return tests;
    }

    private static String randomWord(Random rnd, int length) {
        StringBuilder word = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            word.append((char) ('a' + rnd.nextInt(26)));
        }
        return word.toString();
    }

    private static String shorten(Random rnd, String word) {
        StringBuilder shortened = new StringBuilder();
        int w = 0;
        while (w < word.length()) {
            int kept = Math.min(1 + rnd.nextInt(3), word.length() - w);
            shortened.append(word, w, w + kept);
            w += kept;
            int run = Math.min(1 + rnd.nextInt(30), word.length() - w);
            if (run > 0) {
                shortened.append(run);
                w += run;
            }
        }
        return shortened.toString();
    }

    private static String hugeRuns(char first) {
        StringBuilder shortened = new StringBuilder();
        while (shortened.length() < LENGTH) {
            shortened.append(first).append("9".repeat(30));
        }
        return shortened.toString();
    }
}
