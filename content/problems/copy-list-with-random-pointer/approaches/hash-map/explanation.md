## How it works

1. **Pass 1:** walk the original list and populate `Map<Node, Node> copies` with `curr → new Node(curr.val)`. Keying by `Node` reference keeps duplicate values distinct.
2. **Pass 2:** walk the original list again. For each `curr`, look up `copy = copies.get(curr)` and set `copy.next = copies.get(curr.next)` and `copy.random = copies.get(curr.random)`. Because `copies.get(null)` returns `null`, missing links need no extra branch.
3. Return `copies.get(head)`.

## Complexity

- **Time:** O(n). Two linear passes over the list with O(1) average-time hash-map lookups.
- **Space:** O(n). The hash map holds one entry per node—up to 2·10⁵ entries plus hash-table overhead at the problem's limit.

## Compared with the best approach

This is the clearest two-pass solution and never touches the original list's pointers, which makes it the safest choice when the input list is read-only or shared across threads. When temporary mutation is allowed—as the follow-up invites—interleaving each copy into `curr.next` encodes the exact same mapping inside the list itself, dropping auxiliary space from O(n) to O(1) and avoiding 2·10⁵ hash-table allocations.
