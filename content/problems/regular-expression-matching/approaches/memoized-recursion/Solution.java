class Solution {
    public boolean isMatch(String s, String p) {
        Boolean[][] memo = new Boolean[s.length() + 1][p.length() + 1];
        return matches(s, p, 0, 0, memo);
    }

    private boolean matches(String s, String p, int i, int j, Boolean[][] memo) {
        if (j == p.length()) {
            return i == s.length();
        }
        if (memo[i][j] != null) {
            return memo[i][j];
        }
        boolean first = i < s.length() && (p.charAt(j) == '.' || p.charAt(j) == s.charAt(i));
        boolean result;
        if (j + 1 < p.length() && p.charAt(j + 1) == '*') {
            result = matches(s, p, i, j + 2, memo) || (first && matches(s, p, i + 1, j, memo));
        } else {
            result = first && matches(s, p, i + 1, j + 1, memo);
        }
        memo[i][j] = result;
        return result;
    }
}
