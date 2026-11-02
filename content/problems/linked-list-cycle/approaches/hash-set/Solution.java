class Solution {
    public boolean hasCycle(ListNode head) {
        Set<ListNode> seen = new HashSet<>();
        ListNode node = head;
        while (node != null) {
            if (seen.contains(node)) {
                return true;
            }
            seen.add(node);
            node = node.next;
        }
        return false;
    }
}
