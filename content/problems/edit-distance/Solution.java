class Solution {
    public int minDistance(String word1, String word2) {
        if (word2.length() > word1.length()) {
            return minDistance(word2, word1);
        }
        int m = word1.length();
        int n = word2.length();
        int[] dist = new int[n + 1];
        for (int j = 0; j <= n; j++) {
            dist[j] = j;
        }
        for (int i = 1; i <= m; i++) {
            int diagonal = dist[0];
            dist[0] = i;
            for (int j = 1; j <= n; j++) {
                int above = dist[j];
                if (word1.charAt(i - 1) == word2.charAt(j - 1)) {
                    dist[j] = diagonal;
                } else {
                    dist[j] = 1 + Math.min(diagonal, Math.min(above, dist[j - 1]));
                }
                diagonal = above;
            }
        }
        return dist[n];
    }
}
