class Solution {
    public Node cloneGraph(Node node) {
        if (node == null) {
            return null;
        }
        return clone(node, new HashMap<>());
    }

    private Node clone(Node original, Map<Node, Node> copies) {
        if (copies.containsKey(original)) {
            return copies.get(original);
        }
        Node copy = new Node(original.val);
        copies.put(original, copy);
        for (Node neighbor : original.neighbors) {
            copy.neighbors.add(clone(neighbor, copies));
        }
        return copy;
    }
}
