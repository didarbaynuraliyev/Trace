class Solution {
    public String longestPalindrome(String s) {
        int bestStart = 0;
        int bestLength = 0;
        for (int i = 0; i < s.length(); i++) {
            for (int j = i; j < s.length(); j++) {
                if (isPalindrome(s, i, j) && j - i + 1 > bestLength) {
                    bestStart = i;
                    bestLength = j - i + 1;
                }
            }
        }
        return s.substring(bestStart, bestStart + bestLength);
    }

    private boolean isPalindrome(String s, int left, int right) {
        while (left < right) {
            if (s.charAt(left) != s.charAt(right)) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }
}
