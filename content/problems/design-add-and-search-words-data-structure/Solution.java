class WordDictionary {
    private final Node root = new Node();

    public WordDictionary() {
    }

    public void addWord(String word) {
        Node node = root;
        for (char letter : word.toCharArray()) {
            int i = letter - 'a';
            if (node.next[i] == null) {
                node.next[i] = new Node();
            }
            node = node.next[i];
        }
        node.end = true;
    }

    public boolean search(String word) {
        return matches(word, 0, root);
    }

    private boolean matches(String word, int i, Node node) {
        if (i == word.length()) {
            return node.end;
        }
        char letter = word.charAt(i);
        if (letter != '.') {
            Node next = node.next[letter - 'a'];
            return next != null && matches(word, i + 1, next);
        }
        for (Node next : node.next) {
            if (next != null && matches(word, i + 1, next)) {
                return true;
            }
        }
        return false;
    }

    private static class Node {
        final Node[] next = new Node[26];
        boolean end;
    }
}
