class Solution {
    public int characterReplacement(String s, int k) {
        int best = 0;
        for (int i = 0; i < s.length(); i++) {
            int[] counts = new int[26];
            int maxFreq = 0;
            for (int j = i; j < s.length(); j++) {
                int letter = s.charAt(j) - 'A';
                counts[letter]++;
                maxFreq = Math.max(maxFreq, counts[letter]);
                if (j - i + 1 - maxFreq <= k) {
                    best = Math.max(best, j - i + 1);
                }
            }
        }
        return best;
    }
}
