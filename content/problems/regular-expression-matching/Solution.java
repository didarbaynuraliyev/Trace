class Solution {
    public boolean isMatch(String s, String p) {
        int m = s.length();
        int n = p.length();
        boolean[] match = new boolean[n + 1];
        for (int i = 0; i <= m; i++) {
            boolean diagonal = match[0];
            match[0] = i == 0;
            for (int j = 1; j <= n; j++) {
                boolean above = match[j];
                if (p.charAt(j - 1) == '*') {
                    boolean zero = match[j - 2];
                    boolean more = i > 0 && fits(s.charAt(i - 1), p.charAt(j - 2)) && above;
                    match[j] = zero || more;
                } else {
                    match[j] = i > 0 && fits(s.charAt(i - 1), p.charAt(j - 1)) && diagonal;
                }
                diagonal = above;
            }
        }
        return match[n];
    }

    private boolean fits(char c, char token) {
        return token == '.' || token == c;
    }
}
