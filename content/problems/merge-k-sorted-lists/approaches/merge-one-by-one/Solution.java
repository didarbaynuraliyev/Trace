class Solution {
    public ListNode mergeKLists(ListNode[] lists) {
        ListNode merged = null;
        for (ListNode list : lists) {
            merged = mergeTwo(merged, list);
        }
        return merged;
    }

    private ListNode mergeTwo(ListNode a, ListNode b) {
        ListNode dummy = new ListNode();
        ListNode tail = dummy;
        while (a != null && b != null) {
            if (a.val <= b.val) {
                tail.next = a;
                a = a.next;
            } else {
                tail.next = b;
                b = b.next;
            }
            tail = tail.next;
        }
        tail.next = a != null ? a : b;
        return dummy.next;
    }
}
