class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public int longestIncreasingPath(int[][] matrix) {
        int rows = matrix.length;
        int cols = matrix[0].length;
        int[][] larger = new int[rows][cols];
        Deque<int[]> ready = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                for (int[] d : DIRECTIONS) {
                    int nr = r + d[0];
                    int nc = c + d[1];
                    if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && matrix[nr][nc] > matrix[r][c]) {
                        larger[r][c]++;
                    }
                }
                if (larger[r][c] == 0) {
                    ready.add(new int[] {r, c});
                }
            }
        }
        int layers = 0;
        while (!ready.isEmpty()) {
            layers++;
            for (int k = ready.size(); k > 0; k--) {
                int[] cell = ready.poll();
                for (int[] d : DIRECTIONS) {
                    int nr = cell[0] + d[0];
                    int nc = cell[1] + d[1];
                    if (nr >= 0 && nc >= 0 && nr < rows && nc < cols
                            && matrix[nr][nc] < matrix[cell[0]][cell[1]]) {
                        larger[nr][nc]--;
                        if (larger[nr][nc] == 0) {
                            ready.add(new int[] {nr, nc});
                        }
                    }
                }
            }
        }
        return layers;
    }
}
