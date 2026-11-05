class Solution {
    public int numDecodings(String s) {
        int twoBack = 0;
        int oneBack = 1;
        for (int i = 1; i <= s.length(); i++) {
            char one = s.charAt(i - 1);
            int current = 0;
            if (one != '0') {
                current += oneBack;
            }
            if (i >= 2) {
                int two = (s.charAt(i - 2) - '0') * 10 + (one - '0');
                if (two >= 10 && two <= 26) {
                    current += twoBack;
                }
            }
            twoBack = oneBack;
            oneBack = current;
        }
        return oneBack;
    }
}
