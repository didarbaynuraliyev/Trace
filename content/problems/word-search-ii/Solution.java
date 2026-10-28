class Solution {
    public List<String> findWords(char[][] board, String[] words) {
        Node root = buildTrie(words);
        List<String> found = new ArrayList<>();
        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                dfs(board, r, c, root, found);
            }
        }
        return found;
    }

    private Node buildTrie(String[] words) {
        Node root = new Node();
        for (String word : words) {
            Node node = root;
            for (char letter : word.toCharArray()) {
                int i = letter - 'a';
                if (node.next[i] == null) {
                    node.next[i] = new Node();
                    node.children++;
                }
                node = node.next[i];
            }
            node.word = word;
        }
        return root;
    }

    private void dfs(char[][] board, int r, int c, Node parent, List<String> found) {
        if (r < 0 || c < 0 || r == board.length || c == board[0].length) {
            return;
        }
        char letter = board[r][c];
        if (letter == '#' || parent.next[letter - 'a'] == null) {
            return;
        }
        Node node = parent.next[letter - 'a'];
        if (node.word != null) {
            found.add(node.word);
            node.word = null;
        }
        board[r][c] = '#';
        dfs(board, r + 1, c, node, found);
        dfs(board, r - 1, c, node, found);
        dfs(board, r, c + 1, node, found);
        dfs(board, r, c - 1, node, found);
        board[r][c] = letter;
        if (node.children == 0 && node.word == null) {
            parent.next[letter - 'a'] = null;
            parent.children--;
        }
    }

    private static class Node {
        final Node[] next = new Node[26];
        int children;
        String word;
    }
}
