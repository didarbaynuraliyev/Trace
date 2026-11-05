class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int maxAreaOfIsland(int[][] grid) {
        int rows = grid.length;
        int cols = grid[0].length;
        int best = 0;
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1) {
                    continue;
                }
                grid[r][c] = 0;
                Deque<int[]> queue = new ArrayDeque<>();
                queue.add(new int[] {r, c});
                int size = 0;
                while (!queue.isEmpty()) {
                    int[] cell = queue.poll();
                    size++;
                    for (int[] d : DIRECTIONS) {
                        int nr = cell[0] + d[0];
                        int nc = cell[1] + d[1];
                        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] == 1) {
                            grid[nr][nc] = 0;
                            queue.add(new int[] {nr, nc});
                        }
                    }
                }
                best = Math.max(best, size);
            }
        }
        return best;
    }
}
