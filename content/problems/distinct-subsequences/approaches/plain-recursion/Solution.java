class Solution {
    public int numDistinct(String s, String t) {
        return count(s, t, 0, 0);
    }

    private int count(String s, String t, int i, int j) {
        if (j == t.length()) {
            return 1;
        }
        if (i == s.length()) {
            return 0;
        }
        int ways = count(s, t, i + 1, j);
        if (s.charAt(i) == t.charAt(j)) {
            ways += count(s, t, i + 1, j + 1);
        }
        return ways;
    }
}
