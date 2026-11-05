class Solution {
    public List<String> findWords(char[][] board, String[] words) {
        Set<String> prefixes = new HashSet<>();
        Set<String> remaining = new HashSet<>();
        for (String word : words) {
            for (int end = 1; end <= word.length(); end++) {
                prefixes.add(word.substring(0, end));
            }
            remaining.add(word);
        }
        List<String> found = new ArrayList<>();
        StringBuilder path = new StringBuilder();
        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                dfs(board, r, c, path, prefixes, remaining, found);
            }
        }
        return found;
    }

    private void dfs(char[][] board, int r, int c, StringBuilder path,
                     Set<String> prefixes, Set<String> remaining, List<String> found) {
        if (r < 0 || c < 0 || r == board.length || c == board[0].length || board[r][c] == '#') {
            return;
        }
        char letter = board[r][c];
        path.append(letter);
        String text = path.toString();
        if (prefixes.contains(text)) {
            if (remaining.remove(text)) {
                found.add(text);
            }
            board[r][c] = '#';
            dfs(board, r + 1, c, path, prefixes, remaining, found);
            dfs(board, r - 1, c, path, prefixes, remaining, found);
            dfs(board, r, c + 1, path, prefixes, remaining, found);
            dfs(board, r, c - 1, path, prefixes, remaining, found);
            board[r][c] = letter;
        }
        path.setLength(path.length() - 1);
    }
}
