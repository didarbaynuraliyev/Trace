## How it works

1. Walk the list once and collect every `ListNode` reference into an `ArrayList<ListNode>` named `nodes`.
2. Maintain two indices `lo = 0` and `hi = nodes.size() - 1`.
3. While `lo < hi`, link `nodes.get(lo).next = nodes.get(hi)` and increment `lo`. If `lo == hi`, break; otherwise link `nodes.get(hi).next = nodes.get(lo)` and decrement `hi`.
4. Set `nodes.get(lo).next = null` to cap the new tail—without this, the middle node still points to its old successor and forms a cycle.

## Complexity

- **Time:** O(n). One pass fills `nodes` and one two-pointer pass rewires the `n` links.
- **Space:** O(n). The `nodes` list holds all `n` references (up to 10⁵ entries).

## Compared with the best approach

Putting node references in an array gives you O(1) access from the back without having to find the middle or reverse pointers, so it is fast to write under interview pressure. The follow-up explicitly asks to drop that O(n) buffer: splitting at the middle, reversing the second half in place, and weaving achieves the exact same O(n) time in O(1) extra space.
