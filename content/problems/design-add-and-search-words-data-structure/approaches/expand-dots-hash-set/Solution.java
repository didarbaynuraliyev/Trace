class WordDictionary {
    private final Set<String> words = new HashSet<>();

    public WordDictionary() {
    }

    public void addWord(String word) {
        words.add(word);
    }

    public boolean search(String word) {
        return expand(word.toCharArray(), 0);
    }

    private boolean expand(char[] pattern, int i) {
        if (i == pattern.length) {
            return words.contains(new String(pattern));
        }
        if (pattern[i] != '.') {
            return expand(pattern, i + 1);
        }
        for (char letter = 'a'; letter <= 'z'; letter++) {
            pattern[i] = letter;
            if (expand(pattern, i + 1)) {
                return true;
            }
        }
        pattern[i] = '.';
        return false;
    }
}
