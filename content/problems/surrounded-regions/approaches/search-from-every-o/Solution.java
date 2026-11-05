class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public void solve(char[][] board) {
        int rows = board.length;
        int cols = board[0].length;
        boolean[][] capture = new boolean[rows][cols];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (board[r][c] == 'O' && !reachesEdge(board, r, c)) {
                    capture[r][c] = true;
                }
            }
        }
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (capture[r][c]) {
                    board[r][c] = 'X';
                }
            }
        }
    }

    private boolean reachesEdge(char[][] board, int r, int c) {
        int rows = board.length;
        int cols = board[0].length;
        boolean[][] seen = new boolean[rows][cols];
        Deque<int[]> queue = new ArrayDeque<>();
        seen[r][c] = true;
        queue.add(new int[] {r, c});
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            if (cell[0] == 0 || cell[1] == 0 || cell[0] == rows - 1 || cell[1] == cols - 1) {
                return true;
            }
            for (int[] d : DIRECTIONS) {
                int nr = cell[0] + d[0];
                int nc = cell[1] + d[1];
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && board[nr][nc] == 'O' && !seen[nr][nc]) {
                    seen[nr][nc] = true;
                    queue.add(new int[] {nr, nc});
                }
            }
        }
        return false;
    }
}
