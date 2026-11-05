class Solution {
    public int uniquePaths(int m, int n) {
        return count(m - 1, n - 1);
    }

    private int count(int r, int c) {
        if (r == 0 || c == 0) {
            return 1;
        }
        return count(r - 1, c) + count(r, c - 1);
    }
}
