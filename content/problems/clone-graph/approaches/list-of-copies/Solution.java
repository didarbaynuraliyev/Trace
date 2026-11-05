class Solution {
    public Node cloneGraph(Node node) {
        if (node == null) {
            return null;
        }
        List<Node> originals = new ArrayList<>();
        List<Node> copies = new ArrayList<>();
        originals.add(node);
        copies.add(new Node(node.val));
        Deque<Node> queue = new ArrayDeque<>();
        queue.add(node);
        while (!queue.isEmpty()) {
            Node current = queue.poll();
            Node currentCopy = copies.get(originals.indexOf(current));
            for (Node neighbor : current.neighbors) {
                int index = originals.indexOf(neighbor);
                if (index == -1) {
                    index = originals.size();
                    originals.add(neighbor);
                    copies.add(new Node(neighbor.val));
                    queue.add(neighbor);
                }
                currentCopy.neighbors.add(copies.get(index));
            }
        }
        return copies.get(0);
    }
}
