## How it works

1. Walk `list1` and `list2`, appending every `ListNode` reference into an `ArrayList<ListNode>` named `nodes`.
2. If `nodes` is empty, return `null`.
3. Sort `nodes` by `a.val` using `Integer.compare(a.val, b.val)`.
4. Walk `i` from `0` to `nodes.size() - 2`, wiring `nodes.get(i).next = nodes.get(i + 1)`, set the last node's `next` to `null`, and return `nodes.get(0)`.

## Complexity

- **Time:** O((m + n) log(m + n)). Sorting dominates collecting and relinking the `m + n` nodes.
- **Space:** O(m + n). Every node reference from both lists is held in `nodes` (up to 100 entries at `m, n ≤ 50`).

## Compared with the best approach

Dumping everything into an array and calling `sort` avoids pointer-splicing bugs, which makes it a handy test oracle. Still, it throws away the fact that both inputs are already sorted, paying an extra `log(m + n)` time factor and O(m + n) memory where a dummy head and `tail` pointer merge them in O(m + n) time and O(1) space.
