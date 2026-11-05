class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int longestIncreasingPath(int[][] matrix) {
        int best = 0;
        for (int r = 0; r < matrix.length; r++) {
            for (int c = 0; c < matrix[0].length; c++) {
                best = Math.max(best, longestFrom(matrix, r, c));
            }
        }
        return best;
    }

    private int longestFrom(int[][] matrix, int r, int c) {
        int longest = 1;
        for (int[] d : DIRECTIONS) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nc >= 0 && nr < matrix.length && nc < matrix[0].length
                    && matrix[nr][nc] > matrix[r][c]) {
                longest = Math.max(longest, 1 + longestFrom(matrix, nr, nc));
            }
        }
        return longest;
    }
}
