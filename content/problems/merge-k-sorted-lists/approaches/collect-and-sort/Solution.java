class Solution {
    public ListNode mergeKLists(ListNode[] lists) {
        List<ListNode> nodes = new ArrayList<>();
        for (ListNode head : lists) {
            for (ListNode curr = head; curr != null; curr = curr.next) {
                nodes.add(curr);
            }
        }
        if (nodes.isEmpty()) {
            return null;
        }
        nodes.sort((a, b) -> Integer.compare(a.val, b.val));
        for (int i = 0; i < nodes.size() - 1; i++) {
            nodes.get(i).next = nodes.get(i + 1);
        }
        nodes.get(nodes.size() - 1).next = null;
        return nodes.get(0);
    }
}
