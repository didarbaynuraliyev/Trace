class Solution {
    public boolean exist(char[][] board, String word) {
        StringBuilder path = new StringBuilder();
        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                if (walk(board, word, r, c, path)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean walk(char[][] board, String word, int r, int c, StringBuilder path) {
        if (r < 0 || c < 0 || r == board.length || c == board[0].length || board[r][c] == '#') {
            return false;
        }
        char saved = board[r][c];
        path.append(saved);
        boolean found;
        if (path.length() == word.length()) {
            found = path.toString().equals(word);
        } else {
            board[r][c] = '#';
            found = walk(board, word, r + 1, c, path)
                    || walk(board, word, r - 1, c, path)
                    || walk(board, word, r, c + 1, path)
                    || walk(board, word, r, c - 1, path);
            board[r][c] = saved;
        }
        path.setLength(path.length() - 1);
        return found;
    }
}
