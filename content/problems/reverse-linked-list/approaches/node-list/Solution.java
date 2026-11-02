class Solution {
    public ListNode reverseList(ListNode head) {
        if (head == null) {
            return null;
        }
        List<ListNode> nodes = new ArrayList<>();
        for (ListNode curr = head; curr != null; curr = curr.next) {
            nodes.add(curr);
        }
        for (int i = nodes.size() - 1; i > 0; i--) {
            nodes.get(i).next = nodes.get(i - 1);
        }
        nodes.get(0).next = null;
        return nodes.get(nodes.size() - 1);
    }
}
