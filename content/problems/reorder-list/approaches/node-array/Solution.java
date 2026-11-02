class Solution {
    public void reorderList(ListNode head) {
        List<ListNode> nodes = new ArrayList<>();
        for (ListNode curr = head; curr != null; curr = curr.next) {
            nodes.add(curr);
        }
        int lo = 0;
        int hi = nodes.size() - 1;
        while (lo < hi) {
            nodes.get(lo).next = nodes.get(hi);
            lo++;
            if (lo == hi) {
                break;
            }
            nodes.get(hi).next = nodes.get(lo);
            hi--;
        }
        nodes.get(lo).next = null;
    }
}
