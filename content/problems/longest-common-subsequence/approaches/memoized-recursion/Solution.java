class Solution {
    public int longestCommonSubsequence(String text1, String text2) {
        int[][] memo = new int[text1.length() + 1][text2.length() + 1];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return lcs(text1, text2, text1.length(), text2.length(), memo);
    }

    private int lcs(String text1, String text2, int i, int j, int[][] memo) {
        if (i == 0 || j == 0) {
            return 0;
        }
        if (memo[i][j] != -1) {
            return memo[i][j];
        }
        if (text1.charAt(i - 1) == text2.charAt(j - 1)) {
            memo[i][j] = lcs(text1, text2, i - 1, j - 1, memo) + 1;
        } else {
            memo[i][j] = Math.max(lcs(text1, text2, i - 1, j, memo), lcs(text1, text2, i, j - 1, memo));
        }
        return memo[i][j];
    }
}
