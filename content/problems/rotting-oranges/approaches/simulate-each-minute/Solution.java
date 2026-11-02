class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int orangesRotting(int[][] grid) {
        int minutes = 0;
        while (true) {
            boolean changed = false;
            for (int r = 0; r < grid.length; r++) {
                for (int c = 0; c < grid[0].length; c++) {
                    if (grid[r][c] == 1 && touchesRotten(grid, r, c)) {
                        grid[r][c] = 3;
                        changed = true;
                    }
                }
            }
            if (!changed) {
                break;
            }
            for (int[] row : grid) {
                for (int c = 0; c < row.length; c++) {
                    if (row[c] == 3) {
                        row[c] = 2;
                    }
                }
            }
            minutes++;
        }
        for (int[] row : grid) {
            for (int cell : row) {
                if (cell == 1) {
                    return -1;
                }
            }
        }
        return minutes;
    }

    private boolean touchesRotten(int[][] grid, int r, int c) {
        for (int[] d : DIRECTIONS) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[0].length && grid[nr][nc] == 2) {
                return true;
            }
        }
        return false;
    }
}
