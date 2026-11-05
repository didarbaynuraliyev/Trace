class Solution {
    public List<String> findWords(char[][] board, String[] words) {
        List<String> found = new ArrayList<>();
        for (String word : words) {
            if (exist(board, word)) {
                found.add(word);
            }
        }
        return found;
    }

    private boolean exist(char[][] board, String word) {
        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                if (search(board, word, r, c, 0)) {
                    return true;
                }
            }
        }
        return false;
    }

    private boolean search(char[][] board, String word, int r, int c, int index) {
        if (index == word.length()) {
            return true;
        }
        if (r < 0 || c < 0 || r == board.length || c == board[0].length) {
            return false;
        }
        if (board[r][c] != word.charAt(index)) {
            return false;
        }
        char saved = board[r][c];
        board[r][c] = '#';
        boolean found = search(board, word, r + 1, c, index + 1)
                || search(board, word, r - 1, c, index + 1)
                || search(board, word, r, c + 1, index + 1)
                || search(board, word, r, c - 1, index + 1);
        board[r][c] = saved;
        return found;
    }
}
