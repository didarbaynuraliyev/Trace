## How it works

1. Keep a `dummy` head, a `tail` pointer to the end of the finished prefix, and an `ArrayDeque<ListNode>` (`stack`).
2. Save `groupStart = curr` and push up to `k` nodes onto `stack` while advancing `curr`.
3. If `stack.size() < k`, the list ended inside an incomplete group: link `tail.next = groupStart` so the remaining nodes keep their original order and return `dummy.next`.
4. Otherwise pop all `k` nodes off `stack`, attaching each after `tail` (LIFO order reverses the group), set `tail.next = null` so the last popped node doesn't point back into the group, and repeat.

## Complexity

- **Time:** O(n). Every node is pushed at most once and popped at most once.
- **Space:** O(k). The stack holds at most `k` node references at a time (up to 5000 when `k = n`).

## Compared with the best approach

Using a LIFO stack sidesteps subtle `groupPrev` / `groupNext` pointer choreography, making it easy to write without off-by-one cycles. Still, when `k` is close to `n` its space grows to O(n), whereas flipping arrows in place between `groupPrev` and `groupNext` answers the O(1)-memory follow-up directly.
