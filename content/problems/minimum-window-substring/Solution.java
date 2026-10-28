class Solution {
    public String minWindow(String s, String t) {
        Map<Character, Integer> target = new HashMap<>();
        for (char c : t.toCharArray()) {
            target.merge(c, 1, Integer::sum);
        }
        Map<Character, Integer> window = new HashMap<>();
        int have = 0;
        int need = target.size();
        int bestLeft = 0;
        int bestLength = Integer.MAX_VALUE;
        int left = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (target.containsKey(c)) {
                window.merge(c, 1, Integer::sum);
                if (window.get(c).equals(target.get(c))) {
                    have++;
                }
            }
            while (have == need) {
                if (right - left + 1 < bestLength) {
                    bestLeft = left;
                    bestLength = right - left + 1;
                }
                char out = s.charAt(left);
                if (target.containsKey(out)) {
                    window.merge(out, -1, Integer::sum);
                    if (window.get(out) < target.get(out)) {
                        have--;
                    }
                }
                left++;
            }
        }
        return bestLength == Integer.MAX_VALUE ? "" : s.substring(bestLeft, bestLeft + bestLength);
    }
}
