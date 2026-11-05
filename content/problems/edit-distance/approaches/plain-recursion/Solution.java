class Solution {
    public int minDistance(String word1, String word2) {
        return solve(word1, word2, word1.length(), word2.length());
    }

    private int solve(String word1, String word2, int i, int j) {
        if (i == 0) {
            return j;
        }
        if (j == 0) {
            return i;
        }
        if (word1.charAt(i - 1) == word2.charAt(j - 1)) {
            return solve(word1, word2, i - 1, j - 1);
        }
        int replace = solve(word1, word2, i - 1, j - 1);
        int delete = solve(word1, word2, i - 1, j);
        int insert = solve(word1, word2, i, j - 1);
        return 1 + Math.min(replace, Math.min(delete, insert));
    }
}
