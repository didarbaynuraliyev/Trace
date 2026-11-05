class Solution {
    public boolean isInterleave(String s1, String s2, String s3) {
        if (s1.length() + s2.length() != s3.length()) {
            return false;
        }
        return can(s1, s2, s3, 0, 0);
    }

    private boolean can(String s1, String s2, String s3, int i, int j) {
        if (i == s1.length() && j == s2.length()) {
            return true;
        }
        int k = i + j;
        if (i < s1.length() && s1.charAt(i) == s3.charAt(k) && can(s1, s2, s3, i + 1, j)) {
            return true;
        }
        return j < s2.length() && s2.charAt(j) == s3.charAt(k) && can(s1, s2, s3, i, j + 1);
    }
}
