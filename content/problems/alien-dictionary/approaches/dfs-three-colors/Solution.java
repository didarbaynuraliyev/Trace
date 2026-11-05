class Solution {
    private static final int VISITING = 1;
    private static final int DONE = 2;
    private boolean[][] before;
    private int[] state;
    private StringBuilder finished;

    public String alienOrder(String[] words) {
        before = new boolean[26][26];
        for (int i = 0; i + 1 < words.length; i++) {
            String a = words[i];
            String b = words[i + 1];
            int j = 0;
            while (j < a.length() && j < b.length() && a.charAt(j) == b.charAt(j)) {
                j++;
            }
            if (j == a.length() || j == b.length()) {
                if (a.length() > b.length()) {
                    return "";
                }
            } else {
                before[a.charAt(j) - 'a'][b.charAt(j) - 'a'] = true;
            }
        }
        boolean[] present = lettersIn(words);
        state = new int[26];
        finished = new StringBuilder();
        for (int c = 0; c < 26; c++) {
            if (present[c] && hasCycle(c)) {
                return "";
            }
        }
        return finished.reverse().toString();
    }

    private boolean[] lettersIn(String[] words) {
        boolean[] present = new boolean[26];
        for (String word : words) {
            for (char ch : word.toCharArray()) {
                present[ch - 'a'] = true;
            }
        }
        return present;
    }

    private boolean hasCycle(int c) {
        if (state[c] == VISITING) {
            return true;
        }
        if (state[c] == DONE) {
            return false;
        }
        state[c] = VISITING;
        for (int next = 0; next < 26; next++) {
            if (before[c][next] && hasCycle(next)) {
                return true;
            }
        }
        state[c] = DONE;
        finished.append((char) ('a' + c));
        return false;
    }
}
