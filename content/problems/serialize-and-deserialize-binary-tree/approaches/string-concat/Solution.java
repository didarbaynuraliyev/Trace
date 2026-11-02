class Codec {
    private String serialized;

    public String serialize(TreeNode root) {
        serialized = "";
        write(root);
        return serialized;
    }

    private void write(TreeNode node) {
        if (node == null) {
            serialized += "#,";
            return;
        }
        serialized += node.val + ",";
        write(node.left);
        write(node.right);
    }

    public TreeNode deserialize(String data) {
        Deque<String> tokens = new ArrayDeque<>(Arrays.asList(data.split(",")));
        return read(tokens);
    }

    private TreeNode read(Deque<String> tokens) {
        String token = tokens.poll();
        if (token.equals("#")) {
            return null;
        }
        TreeNode node = new TreeNode(Integer.parseInt(token));
        node.left = read(tokens);
        node.right = read(tokens);
        return node;
    }
}
