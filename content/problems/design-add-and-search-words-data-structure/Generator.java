class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int words = 40_000;
        int queries = 40_000;
        List<String> stored = new ArrayList<>();
        List<String> ops = new ArrayList<>(List.of("WordDictionary"));
        List<List<Object>> args = new ArrayList<>();
        args.add(List.of());
        for (int i = 0; i < words; i++) {
            String word = randomWord(rnd, 10);
            stored.add(word);
            ops.add("addWord");
            args.add(List.of(word));
        }
        for (int i = 0; i < queries; i++) {
            String source = rnd.nextInt(4) == 0 ? stored.get(words - 1 - rnd.nextInt(words / 10)) : randomWord(rnd, 10);
            char[] query = source.toCharArray();
            int dots = 1 + rnd.nextInt(2);
            for (int d = 0; d < dots; d++) {
                query[rnd.nextInt(query.length)] = '.';
            }
            ops.add("search");
            args.add(List.of(new String(query)));
        }
        return List.of(Map.of("ops", ops, "args", args));
    }

    private static String randomWord(Random rnd, int length) {
        char[] letters = new char[length];
        for (int i = 0; i < length; i++) {
            letters[i] = (char) ('a' + rnd.nextInt(26));
        }
        return new String(letters);
    }
}
