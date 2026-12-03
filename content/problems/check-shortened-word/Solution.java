class Solution {
    public boolean describes(String word, String shortened) {
        int w = 0;
        int s = 0;
        while (s < shortened.length()) {
            char c = shortened.charAt(s);
            if (Character.isLetter(c)) {
                if (w == word.length() || word.charAt(w) != c) {
                    return false;
                }
                w++;
                s++;
                continue;
            }
            if (c == '0') {
                return false;
            }
            int run = 0;
            while (s < shortened.length() && Character.isDigit(shortened.charAt(s))) {
                run = run * 10 + (shortened.charAt(s) - '0');
                if (run > word.length() - w) {
                    return false;
                }
                s++;
            }
            w += run;
        }
        return w == word.length();
    }
}
