class Solution {
    public String minWindow(String s, String t) {
        int[] target = new int[128];
        for (int i = 0; i < t.length(); i++) {
            target[t.charAt(i)]++;
        }
        int[] window = new int[128];
        int bestLeft = 0;
        int bestLength = Integer.MAX_VALUE;
        int left = 0;
        for (int right = 0; right < s.length(); right++) {
            window[s.charAt(right)]++;
            while (covers(window, target)) {
                if (right - left + 1 < bestLength) {
                    bestLeft = left;
                    bestLength = right - left + 1;
                }
                window[s.charAt(left)]--;
                left++;
            }
        }
        return bestLength == Integer.MAX_VALUE ? "" : s.substring(bestLeft, bestLeft + bestLength);
    }

    private boolean covers(int[] window, int[] target) {
        for (int c = 'A'; c <= 'z'; c++) {
            if (window[c] < target[c]) {
                return false;
            }
        }
        return true;
    }
}
