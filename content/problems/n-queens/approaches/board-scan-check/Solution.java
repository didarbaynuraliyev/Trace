class Solution {
    public List<List<String>> solveNQueens(int n) {
        char[][] board = new char[n][n];
        for (char[] row : board) {
            Arrays.fill(row, '.');
        }
        List<List<String>> result = new ArrayList<>();
        place(board, 0, result);
        return result;
    }

    private void place(char[][] board, int row, List<List<String>> result) {
        int n = board.length;
        if (row == n) {
            List<String> rows = new ArrayList<>();
            for (char[] line : board) {
                rows.add(new String(line));
            }
            result.add(rows);
            return;
        }
        for (int col = 0; col < n; col++) {
            if (!safe(board, row, col)) {
                continue;
            }
            board[row][col] = 'Q';
            place(board, row + 1, result);
            board[row][col] = '.';
        }
    }

    private boolean safe(char[][] board, int row, int col) {
        for (int r = 0; r < row; r++) {
            if (board[r][col] == 'Q') {
                return false;
            }
        }
        for (int r = row - 1, c = col - 1; r >= 0 && c >= 0; r--, c--) {
            if (board[r][c] == 'Q') {
                return false;
            }
        }
        for (int r = row - 1, c = col + 1; r >= 0 && c < board.length; r--, c++) {
            if (board[r][c] == 'Q') {
                return false;
            }
        }
        return true;
    }
}
