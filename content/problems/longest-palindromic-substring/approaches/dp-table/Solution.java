class Solution {
    public String longestPalindrome(String s) {
        int n = s.length();
        boolean[][] pal = new boolean[n][n];
        int bestStart = 0;
        int bestLength = 0;
        for (int i = n - 1; i >= 0; i--) {
            for (int j = i; j < n; j++) {
                if (s.charAt(i) == s.charAt(j) && (j - i < 2 || pal[i + 1][j - 1])) {
                    pal[i][j] = true;
                    if (j - i + 1 > bestLength) {
                        bestStart = i;
                        bestLength = j - i + 1;
                    }
                }
            }
        }
        return s.substring(bestStart, bestStart + bestLength);
    }
}
