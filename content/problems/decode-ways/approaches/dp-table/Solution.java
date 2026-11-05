class Solution {
    public int numDecodings(String s) {
        int n = s.length();
        int[] dp = new int[n + 1];
        dp[0] = 1;
        for (int i = 1; i <= n; i++) {
            char one = s.charAt(i - 1);
            if (one != '0') {
                dp[i] += dp[i - 1];
            }
            if (i >= 2) {
                int two = (s.charAt(i - 2) - '0') * 10 + (one - '0');
                if (two >= 10 && two <= 26) {
                    dp[i] += dp[i - 2];
                }
            }
        }
        return dp[n];
    }
}
