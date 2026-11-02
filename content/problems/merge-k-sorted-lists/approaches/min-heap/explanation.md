## How it works

1. Create a `PriorityQueue<ListNode>` ordered by `Integer.compare(a.val, b.val)` and offer the head of every non-empty list in `lists`.
2. Anchor the result with a `dummy` node and `tail = dummy`.
3. While the heap is non-empty, `poll()` the smallest front `node`, attach `tail.next = node`, advance `tail = node`, and if `node.next != null` offer `node.next` back into the heap.
4. Return `dummy.next`.

## Complexity

- **Time:** O(N log k). Every one of the `N` nodes is offered and polled once, and the heap holds at most `k` nodes (`log₂(2·10⁴) ≈ 15` levels).
- **Space:** O(k). The `PriorityQueue` stores up to `k` list heads at once (up to `2·10⁴` entries).

## Compared with the best approach

The min-heap shines when inputs arrive lazily as **streams** or external-memory iterators where you want the smallest outputs immediately without waiting for pairwise rounds to finish. When all `k` linked lists already sit in memory inside `lists[]`, bottom-up pairwise merging matches the O(N log k) time bound with **O(1) extra space** and avoids per-node heap sift overhead.
