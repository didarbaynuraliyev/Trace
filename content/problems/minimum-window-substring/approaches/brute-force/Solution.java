class Solution {
    public String minWindow(String s, String t) {
        int[] target = new int[128];
        int need = 0;
        for (int i = 0; i < t.length(); i++) {
            char c = t.charAt(i);
            if (target[c] == 0) {
                need++;
            }
            target[c]++;
        }
        int bestLeft = 0;
        int bestLength = Integer.MAX_VALUE;
        for (int i = 0; i < s.length(); i++) {
            int[] window = new int[128];
            int have = 0;
            for (int j = i; j < s.length(); j++) {
                char c = s.charAt(j);
                window[c]++;
                if (target[c] > 0 && window[c] == target[c]) {
                    have++;
                }
                if (have == need) {
                    if (j - i + 1 < bestLength) {
                        bestLeft = i;
                        bestLength = j - i + 1;
                    }
                    break;
                }
            }
        }
        return bestLength == Integer.MAX_VALUE ? "" : s.substring(bestLeft, bestLeft + bestLength);
    }
}
