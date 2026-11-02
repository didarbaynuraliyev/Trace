## How it works

1. Walk the list with `curr` and push every `ListNode` reference into an `ArrayList<ListNode>` named `nodes`.
2. Compute `idx = nodes.size() - n`, the 0-based index of the node to remove.
3. If `idx == 0`, the head itself is removed, so return `head.next`.
4. Otherwise, bypass `nodes.get(idx)` by setting `nodes.get(idx - 1).next = nodes.get(idx).next` and return `head`.

## Complexity

- **Time:** O(L). One pass fills `nodes`, and unlinking by index is O(1).
- **Space:** O(L). All `L` node references sit in `nodes` (up to 100 entries at `L ≤ 100`).

## Compared with the best approach

Turning a linked list into an indexed array eliminates pointer-gap arithmetic, though you still need an `idx == 0` branch for the head. Two pointers at a fixed gap of `n + 1` (with a dummy head) keep the single-pass property while dropping extra space from O(L) to O(1).
