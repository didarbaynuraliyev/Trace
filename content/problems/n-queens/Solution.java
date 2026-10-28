class Solution {
    public List<List<String>> solveNQueens(int n) {
        char[][] board = new char[n][n];
        for (char[] row : board) {
            Arrays.fill(row, '.');
        }
        List<List<String>> result = new ArrayList<>();
        place(board, 0, new HashSet<>(), new HashSet<>(), new HashSet<>(), result);
        return result;
    }

    private void place(char[][] board, int row, Set<Integer> cols, Set<Integer> diagonals,
                       Set<Integer> antiDiagonals, List<List<String>> result) {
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
            if (cols.contains(col) || diagonals.contains(row - col) || antiDiagonals.contains(row + col)) {
                continue;
            }
            board[row][col] = 'Q';
            cols.add(col);
            diagonals.add(row - col);
            antiDiagonals.add(row + col);
            place(board, row + 1, cols, diagonals, antiDiagonals, result);
            board[row][col] = '.';
            cols.remove(col);
            diagonals.remove(row - col);
            antiDiagonals.remove(row + col);
        }
    }
}
