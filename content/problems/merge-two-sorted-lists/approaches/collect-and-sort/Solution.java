class Solution {
    public ListNode mergeTwoLists(ListNode list1, ListNode list2) {
        List<ListNode> nodes = new ArrayList<>();
        for (ListNode curr = list1; curr != null; curr = curr.next) {
            nodes.add(curr);
        }
        for (ListNode curr = list2; curr != null; curr = curr.next) {
            nodes.add(curr);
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
