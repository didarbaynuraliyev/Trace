class Solution {
    public int uniquePaths(int m, int n) {
        int moves = m + n - 2;
        int k = Math.min(m, n) - 1;
        long paths = 1;
        for (int i = 1; i <= k; i++) {
            paths = paths * (moves - k + i) / i;
        }
        return (int) paths;
    }
}
