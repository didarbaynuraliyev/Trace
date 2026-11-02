## How it works

1. Start `curr` at `head`. As long as at least two nodes remain after `curr` (`curr.next != null && curr.next.next != null`), the current tail belongs right after `curr`.
2. Walk `prevTail` from `curr` until `prevTail.next.next == null`, so `tail = prevTail.next` is the last node.
3. Unlink `tail` by setting `prevTail.next = null`, splice it in via `tail.next = curr.next` and `curr.next = tail`, and advance `curr = tail.next`.

## Complexity

- **Time:** O(n²). There are `⌊(n − 1) / 2⌋` rounds, and round `k` walks `n − 2k` middle nodes to find the tail—about `n² / 4 ≈ 2.5·10⁹` pointer steps at `n = 10⁵`.
- **Space:** O(1). Only `curr`, `prevTail`, and `tail` pointers are used.

## Compared with the best approach

It uses O(1) space because it never allocates a buffer, and on tiny lists it makes the front-back alternation obvious. The problem is that singly linked lists have no `prev` pointer, so finding each tail re-walks the unplaced middle from scratch. Reversing the second half once turns every backward step into an O(1) `.next` hop and drops the runtime from O(n²) to O(n).
