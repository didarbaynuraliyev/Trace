class WordDictionary {
    private final List<String> words = new ArrayList<>();

    public WordDictionary() {
    }

    public void addWord(String word) {
        words.add(word);
    }

    public boolean search(String word) {
        for (String stored : words) {
            if (fits(word, stored)) {
                return true;
            }
        }
        return false;
    }

    private boolean fits(String pattern, String stored) {
        if (pattern.length() != stored.length()) {
            return false;
        }
        for (int i = 0; i < pattern.length(); i++) {
            char letter = pattern.charAt(i);
            if (letter != '.' && letter != stored.charAt(i)) {
                return false;
            }
        }
        return true;
    }
}
