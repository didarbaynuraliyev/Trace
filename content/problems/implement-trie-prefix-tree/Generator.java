class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int words = 50_000;
        int queries = 50_000;
        List<String> stored = new ArrayList<>();
        List<String> ops = new ArrayList<>(List.of("Trie"));
        List<List<Object>> args = new ArrayList<>();
        args.add(List.of());
        for (int i = 0; i < words; i++) {
            String word = randomWord(rnd, 6 + rnd.nextInt(7));
            stored.add(word);
            ops.add("insert");
            args.add(List.of(word));
        }
        for (int i = 0; i < queries; i++) {
            boolean prefix = rnd.nextBoolean();
            String text = randomWord(rnd, 6 + rnd.nextInt(7));
            if (rnd.nextInt(4) == 0) {
                String recent = stored.get(words - 1 - rnd.nextInt(words / 10));
                text = prefix ? recent.substring(0, 6 + rnd.nextInt(recent.length() - 5)) : recent;
            }
            ops.add(prefix ? "startsWith" : "search");
            args.add(List.of(text));
        }
        return List.of(Map.of("ops", ops, "args", args));
    }

    private static String randomWord(Random rnd, int length) {
        char[] letters = new char[length];
        for (int i = 0; i < length; i++) {
            letters[i] = (char) ('a' + rnd.nextInt(10));
        }
        return new String(letters);
    }
}
