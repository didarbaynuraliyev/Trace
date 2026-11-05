class Solution {
    public boolean checkValidString(String s) {
        int n = s.length();
        boolean[][] dp = new boolean[n + 1][n + 1];
        dp[0][0] = true;
        for (int i = 0; i < n; i++) {
            char c = s.charAt(i);
            for (int open = 0; open <= i; open++) {
                if (!dp[i][open]) {
                    continue;
                }
                if (c != ')') {
                    dp[i + 1][open + 1] = true;
                }
                if (c == '*') {
                    dp[i + 1][open] = true;
                }
                if (c != '(' && open > 0) {
                    dp[i + 1][open - 1] = true;
                }
            }
        }
        return dp[n][0];
    }
}
