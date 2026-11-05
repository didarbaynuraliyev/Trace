class Solution {
    public boolean exist(char[][] board, String word) {
        boolean[][] visited = new boolean[board.length][board[0].length];
        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                if (search(board, word, visited, r, c, 0)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean search(char[][] board, String word, boolean[][] visited, int r, int c, int index) {
        if (index == word.length()) {
            return true;
        }
        if (r < 0 || c < 0 || r == board.length || c == board[0].length) {
            return false;
        }
        if (visited[r][c] || board[r][c] != word.charAt(index)) {
            return false;
        }
        visited[r][c] = true;
        boolean found = search(board, word, visited, r + 1, c, index + 1)
                || search(board, word, visited, r - 1, c, index + 1)
                || search(board, word, visited, r, c + 1, index + 1)
                || search(board, word, visited, r, c - 1, index + 1);
        visited[r][c] = false;
        return found;
    }
}
