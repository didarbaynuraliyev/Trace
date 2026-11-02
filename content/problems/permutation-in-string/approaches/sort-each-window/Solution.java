class Solution {
    public boolean checkInclusion(String s1, String s2) {
        int m = s1.length();
        if (m > s2.length()) {
            return false;
        }
        char[] target = s1.toCharArray();
        Arrays.sort(target);
        for (int i = 0; i <= s2.length() - m; i++) {
            char[] win = s2.substring(i, i + m).toCharArray();
            Arrays.sort(win);
            if (Arrays.equals(target, win)) {
                return true;
            }
        }
        return false;
    }
}
