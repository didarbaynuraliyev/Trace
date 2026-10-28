class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int orangesRotting(int[][] grid) {
        Deque<int[]> rotten = new ArrayDeque<>();
        int fresh = 0;
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == 2) {
                    rotten.add(new int[] {r, c});
                } else if (grid[r][c] == 1) {
                    fresh++;
                }
            }
        }
        int minutes = 0;
        while (fresh > 0 && !rotten.isEmpty()) {
            minutes++;
            for (int k = rotten.size(); k > 0; k--) {
                fresh -= spread(grid, rotten.poll(), rotten);
            }
        }
        return fresh == 0 ? minutes : -1;
    }

    private int spread(int[][] grid, int[] cell, Deque<int[]> rotten) {
        int infected = 0;
        for (int[] d : DIRECTIONS) {
            int r = cell[0] + d[0];
            int c = cell[1] + d[1];
            if (r >= 0 && r < grid.length && c >= 0 && c < grid[0].length && grid[r][c] == 1) {
                grid[r][c] = 2;
                rotten.add(new int[] {r, c});
                infected++;
            }
        }
        return infected;
    }
}
