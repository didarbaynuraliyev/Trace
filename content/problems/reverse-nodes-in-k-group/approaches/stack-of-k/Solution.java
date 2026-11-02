class Solution {
    public ListNode reverseKGroup(ListNode head, int k) {
        ListNode dummy = new ListNode(0, head);
        ListNode tail = dummy;
        Deque<ListNode> stack = new ArrayDeque<>();
        ListNode curr = head;
        while (curr != null) {
            ListNode groupStart = curr;
            while (curr != null && stack.size() < k) {
                stack.push(curr);
                curr = curr.next;
            }
            if (stack.size() < k) {
                tail.next = groupStart;
                return dummy.next;
            }
            while (!stack.isEmpty()) {
                tail.next = stack.pop();
                tail = tail.next;
            }
            tail.next = null;
        }
        return dummy.next;
    }
}
