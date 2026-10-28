You are given the `head` of a singly linked list in which every node has two pointers: `next`, as usual, and `random`, which may point to any node of the same list (including the node itself) or be `null`.

Build a deep copy of the list and return its head. The copy must consist entirely of brand-new nodes: for every original node there is exactly one new node with the same `val`, and the new nodes' `next` and `random` pointers must reproduce the original structure using only new nodes. No pointer in the copy may refer to a node of the original list.

In the tests, a list is written as `[[val, randomIndex], ...]`, where `randomIndex` is the position of the node that `random` points to, or `null`.

### Constraints

- `0 ≤ number of nodes ≤ 2·10⁵`
- `-10⁴ ≤ Node.val ≤ 10⁴`
- Every `random` is `null` or points to a node in the list.

### Follow-up

The straightforward approach uses a map with O(n) extra space. Can you build the copy using only O(1) extra space besides the new nodes?
