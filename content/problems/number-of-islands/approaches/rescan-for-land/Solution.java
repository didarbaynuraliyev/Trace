class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int numIslands(char[][] grid) {
        int islands = 0;
        int[] land = findLand(grid);
        while (land != null) {
            islands++;
            sink(grid, land[0], land[1]);
            land = findLand(grid);
        }
        return islands;
    }

    private int[] findLand(char[][] grid) {
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == '1') {
                    return new int[] {r, c};
                }
            }
        }
        return null;
    }

    private void sink(char[][] grid, int r, int c) {
        grid[r][c] = '0';
        Deque<int[]> queue = new ArrayDeque<>();
        queue.add(new int[] {r, c});
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : DIRECTIONS) {
                int nr = cell[0] + d[0];
                int nc = cell[1] + d[1];
                if (nr >= 0 && nr < grid.length && nc >= 0 && nc < grid[0].length && grid[nr][nc] == '1') {
                    grid[nr][nc] = '0';
                    queue.add(new int[] {nr, nc});
                }
            }
        }
    }
}
