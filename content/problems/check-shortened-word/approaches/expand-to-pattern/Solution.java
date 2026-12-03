class Solution {
    public boolean describes(String word, String shortened) {
        StringBuilder pattern = new StringBuilder();
        int s = 0;
        while (s < shortened.length()) {
            char c = shortened.charAt(s);
            if (Character.isLetter(c)) {
                pattern.append(c);
                s++;
                continue;
            }
            if (c == '0') {
                return false;
            }
            int run = 0;
            while (s < shortened.length() && Character.isDigit(shortened.charAt(s))) {
                run = Math.min(run * 10 + (shortened.charAt(s) - '0'), word.length() + 1);
                s++;
            }
            pattern.append("?".repeat(run));
        }
        return matches(pattern, word);
    }

    private boolean matches(StringBuilder pattern, String word) {
        if (pattern.length() != word.length()) {
            return false;
        }
        for (int i = 0; i < word.length(); i++) {
            char expected = pattern.charAt(i);
            if (expected != '?' && expected != word.charAt(i)) {
                return false;
            }
        }
        return true;
    }
}
