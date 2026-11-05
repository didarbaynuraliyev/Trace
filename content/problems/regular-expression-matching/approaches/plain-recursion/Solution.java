class Solution {
    public boolean isMatch(String s, String p) {
        return matches(s, p, 0, 0);
    }

    private boolean matches(String s, String p, int i, int j) {
        if (j == p.length()) {
            return i == s.length();
        }
        boolean first = i < s.length() && (p.charAt(j) == '.' || p.charAt(j) == s.charAt(i));
        if (j + 1 < p.length() && p.charAt(j + 1) == '*') {
            return matches(s, p, i, j + 2) || (first && matches(s, p, i + 1, j));
        }
        return first && matches(s, p, i + 1, j + 1);
    }
}
