class Solution {
    public int uniquePaths(int m, int n) {
        int[][] memo = new int[m][n];
        return count(m - 1, n - 1, memo);
    }

    private int count(int r, int c, int[][] memo) {
        if (r == 0 || c == 0) {
            return 1;
        }
        if (memo[r][c] == 0) {
            memo[r][c] = count(r - 1, c, memo) + count(r, c - 1, memo);
        }
        return memo[r][c];
    }
}
