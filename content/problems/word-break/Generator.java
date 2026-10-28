class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        List<String> runs = new ArrayList<>();
        for (int len = 1; len <= 10; len++) runs.add("a".repeat(len));
        tests.add(Map.of("s", "a".repeat(299) + "b", "wordDict", runs));
        tests.add(Map.of("s", "a".repeat(150) + "b" + "a".repeat(149), "wordDict", runs));
        Set<String> picked = new LinkedHashSet<>();
        while (picked.size() < 1000) {
            int len = 1 + rnd.nextInt(20);
            StringBuilder word = new StringBuilder();
            for (int k = 0; k < len; k++) word.append((char) ('a' + rnd.nextInt(26)));
            picked.add(word.toString());
        }
        List<String> dict = new ArrayList<>(picked);
        StringBuilder text = new StringBuilder();
        while (true) {
            String word = dict.get(rnd.nextInt(dict.size()));
            if (text.length() + word.length() > 300) break;
            text.append(word);
        }
        tests.add(Map.of("s", text.toString(), "wordDict", dict));
        return tests;
    }
}
