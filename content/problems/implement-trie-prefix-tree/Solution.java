class Trie {
    private final Node root = new Node();

    public Trie() {
    }

    public void insert(String word) {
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
        Node node = walk(word);
        return node != null && node.end;
    }

    public boolean startsWith(String prefix) {
        return walk(prefix) != null;
    }

    private Node walk(String text) {
        Node node = root;
        for (char letter : text.toCharArray()) {
            node = node.next[letter - 'a'];
            if (node == null) {
                return null;
            }
        }
        return node;
    }

    private static class Node {
        final Node[] next = new Node[26];
        boolean end;
    }
}
