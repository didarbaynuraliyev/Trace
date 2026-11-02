class Solution {
    public void reorderList(ListNode head) {
        ListNode curr = head;
        while (curr != null && curr.next != null && curr.next.next != null) {
            ListNode prevTail = curr;
            while (prevTail.next.next != null) {
                prevTail = prevTail.next;
            }
            ListNode tail = prevTail.next;
            prevTail.next = null;
            tail.next = curr.next;
            curr.next = tail;
            curr = tail.next;
        }
    }
}
