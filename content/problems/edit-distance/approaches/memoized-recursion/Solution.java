class Solution {
    public int minDistance(String word1, String word2) {
        int[][] memo = new int[word1.length() + 1][word2.length() + 1];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return solve(word1, word2, word1.length(), word2.length(), memo);
    }

    private int solve(String word1, String word2, int i, int j, int[][] memo) {
        if (i == 0) {
            return j;
        }
        if (j == 0) {
            return i;
        }
        if (memo[i][j] != -1) {
            return memo[i][j];
        }
        if (word1.charAt(i - 1) == word2.charAt(j - 1)) {
            memo[i][j] = solve(word1, word2, i - 1, j - 1, memo);
        } else {
            int replace = solve(word1, word2, i - 1, j - 1, memo);
            int delete = solve(word1, word2, i - 1, j, memo);
            int insert = solve(word1, word2, i, j - 1, memo);
            memo[i][j] = 1 + Math.min(replace, Math.min(delete, insert));
        }
        return memo[i][j];
    }
}
