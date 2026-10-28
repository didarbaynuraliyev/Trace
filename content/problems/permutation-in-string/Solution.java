class Solution {
    public boolean checkInclusion(String s1, String s2) {
        int[] need = new int[26];
        for (char c : s1.toCharArray()) {
            need[c - 'a']++;
        }
        int missing = s1.length();
        for (int right = 0; right < s2.length(); right++) {
            int incoming = s2.charAt(right) - 'a';
            if (need[incoming] > 0) {
                missing--;
            }
            need[incoming]--;
            int leaving = right - s1.length();
            if (leaving >= 0) {
                int outgoing = s2.charAt(leaving) - 'a';
                need[outgoing]++;
                if (need[outgoing] > 0) {
                    missing++;
                }
            }
            if (missing == 0) {
                return true;
            }
        }
        return false;
    }
}
