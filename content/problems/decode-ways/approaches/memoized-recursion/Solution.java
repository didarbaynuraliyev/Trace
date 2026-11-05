class Solution {
    public int numDecodings(String s) {
        int[] memo = new int[s.length()];
        Arrays.fill(memo, -1);
        return count(s, 0, memo);
    }

    private int count(String s, int i, int[] memo) {
        if (i == s.length()) {
            return 1;
        }
        if (s.charAt(i) == '0') {
            return 0;
        }
        if (memo[i] != -1) {
            return memo[i];
        }
        int ways = count(s, i + 1, memo);
        if (i + 1 < s.length() && (s.charAt(i) - '0') * 10 + (s.charAt(i + 1) - '0') <= 26) {
            ways += count(s, i + 2, memo);
        }
        memo[i] = ways;
        return ways;
    }
}
