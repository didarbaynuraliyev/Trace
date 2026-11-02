class Solution {
    public ListNode removeNthFromEnd(ListNode head, int n) {
        List<ListNode> nodes = new ArrayList<>();
        for (ListNode curr = head; curr != null; curr = curr.next) {
            nodes.add(curr);
        }
        int idx = nodes.size() - n;
        if (idx == 0) {
            return head.next;
        }
        nodes.get(idx - 1).next = nodes.get(idx).next;
        return head;
    }
}
