class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        char[][] board = new char[12][12];
        for (char[] row : board) {
            Arrays.fill(row, 'a');
        }
        List<Character> letters = new ArrayList<>();
        for (char letter = 'b'; letter <= 'z'; letter++) {
            letters.add(letter);
        }
        Collections.shuffle(letters, rnd);
        List<Character> rare = letters.subList(0, 20);
        int k = 0;
        for (int c = 0; c < 12; c += 2) {
            board[0][c] = rare.get(k++);
            board[11][c + 1] = rare.get(k++);
        }
        for (int r = 2; r < 10; r += 2) {
            board[r][0] = rare.get(k++);
            board[r + 1][11] = rare.get(k++);
        }
        Set<String> words = new LinkedHashSet<>();
        addWords(words, rnd, rare, 8, 400);
        addWords(words, rnd, rare, 7, 8000);
        addWords(words, rnd, rare, 6, 12000);
        List<String> shuffled = new ArrayList<>(words);
        Collections.shuffle(shuffled, rnd);
        return List.of(Map.of("board", board, "words", shuffled.toArray(new String[0])));
    }

    private static void addWords(Set<String> words, Random rnd, List<Character> rare, int run, int count) {
        int target = words.size() + count;
        while (words.size() < target) {
            StringBuilder word = new StringBuilder("a".repeat(run));
            word.append(rare.get(rnd.nextInt(rare.size())));
            while (word.length() < 10) {
                int pick = rnd.nextInt(rare.size() + 1);
                word.append(pick == rare.size() ? 'a' : rare.get(pick));
            }
            words.add(word.toString());
        }
    }
}
