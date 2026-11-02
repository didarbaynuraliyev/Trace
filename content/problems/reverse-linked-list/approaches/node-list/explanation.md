## How it works

1. Handle the empty-list edge case (`head == null`).
2. Walk the list with `curr` and append every `ListNode` reference to an `ArrayList<ListNode>` named `nodes`.
3. Loop `i` backward from `nodes.size() - 1` down to `1`, setting `nodes.get(i).next = nodes.get(i - 1)` so each node points to its predecessor.
4. Clear the old head's forward link (`nodes.get(0).next = null`) to avoid creating a 2-cycle at the end, and return `nodes.get(nodes.size() - 1)`.

## Complexity

- **Time:** O(n). One pass collects the `n` nodes and a second pass rewires the `n` links.
- **Space:** O(n). The `nodes` list stores up to 5000 references at the problem's limit.

## Compared with the best approach

Random access makes backward relinking effortless because `nodes.get(i - 1)` is right there, which makes this a comfortable sanity-check solution. However, keeping three rolling pointers (`prev`, `curr`, `next`) flips each arrow as you walk forward, cutting extra memory from O(n) to O(1) and finishing in a single pass.
