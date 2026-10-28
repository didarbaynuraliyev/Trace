class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        Set<String> words = new LinkedHashSet<>();
        while (words.size() < 49_999) {
            words.add(randomWord(rnd));
        }
        String begin = randomWord(rnd);
        List<String> isolated = new ArrayList<>(words);
        isolated.add("zzzzzz");
        List<String> reachable = new ArrayList<>(words);
        String end = reachable.get(rnd.nextInt(reachable.size()));
        while (end.equals(begin)) {
            end = reachable.get(rnd.nextInt(reachable.size()));
        }
        return List.of(
                Map.of("beginWord", begin, "endWord", "zzzzzz", "wordList", isolated),
                Map.of("beginWord", begin, "endWord", end, "wordList", reachable));
    }

    private static String randomWord(Random rnd) {
        char[] letters = new char[6];
        for (int i = 0; i < letters.length; i++) {
            letters[i] = (char) ('a' + rnd.nextInt(8));
        }
        return new String(letters);
    }
}
