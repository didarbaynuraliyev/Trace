class Solution {
    public Node copyRandomList(Node head) {
        Node dummy = new Node(0);
        Node tail = dummy;
        for (Node curr = head; curr != null; curr = curr.next) {
            tail.next = new Node(curr.val);
            tail = tail.next;
        }
        Node curr = head;
        Node copy = dummy.next;
        while (curr != null) {
            if (curr.random != null) {
                Node scanOrig = head;
                Node scanCopy = dummy.next;
                while (scanOrig != curr.random) {
                    scanOrig = scanOrig.next;
                    scanCopy = scanCopy.next;
                }
                copy.random = scanCopy;
            }
            curr = curr.next;
            copy = copy.next;
        }
        return dummy.next;
    }
}
