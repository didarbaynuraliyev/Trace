class Solution {
    public int maxAreaOfIsland(int[][] grid) {
        int best = 0;
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == 1) {
                    boolean[][] seen = new boolean[grid.length][grid[0].length];
                    best = Math.max(best, area(grid, seen, r, c));
                }
            }
        }
        return best;
    }

    private int area(int[][] grid, boolean[][] seen, int r, int c) {
        if (r < 0 || r >= grid.length || c < 0 || c >= grid[0].length || grid[r][c] != 1 || seen[r][c]) {
            return 0;
        }
        seen[r][c] = true;
        int size = 1;
        size += area(grid, seen, r + 1, c);
        size += area(grid, seen, r - 1, c);
        size += area(grid, seen, r, c + 1);
        size += area(grid, seen, r, c - 1);
        return size;
    }
}
